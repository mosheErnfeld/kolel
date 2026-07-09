import * as authorizedPhoneRepo from "../repositories/authorizedPhone.repository.js";
import * as attendanceService from "./attendance.service.js";
import { AppError } from "../utils/AppError.js";
import { rethrowAsAppError } from "../utils/dbError.mapper.js";
import {
  toIsraelDatetime,
  normalizeWallClockInput,
  israelDatetimeToMinute,
} from "../utils/time.js";

// ─── helpers ────────────────────────────────────────────────────────────────

function normalizePhone({ phone, description }) {
  return {
    phone: typeof phone === "string" ? phone.trim() : phone,
    description:
      typeof description === "string" && description.trim()
        ? description.trim()
        : null,
  };
}

function validatePhone(phone, fields = {}) {
  if (!phone || typeof phone !== "string" || phone.length === 0) {
    fields.phone = "שדה חובה";
    return fields;
  }
  if (!/^\d{7,15}$/.test(phone)) {
    fields.phone = "מספר טלפון לא תקין";
  }
  return fields;
}

/** ברירת מחדל valid_from מיידי - דקה נוכחית, שניות :00 */
function defaultValidFromNow(nowIsrael) {
  return `${nowIsrael.slice(0, 17)}00`;
}

async function phoneHasUsage(phoneId) {
  return await attendanceService.existsByAuthorizedPhone(phoneId);
}

async function assertNoPhoneUsage(phoneId, { blockField = null } = {}) {
  if (await phoneHasUsage(phoneId)) {
    throw new AppError({
      statusCode: 409,
      code: "PHONE_HAS_USAGE",
      message: "לא ניתן לשנות או למחוק מספר ששימש לדיווחי נוכחות",
      fields: blockField ? { [blockField]: "המספר שימש לדיווחי נוכחות" } : undefined,
    });
  }
}

// ─── authorized phones ───────────────────────────────────────────────────────

export async function list() {
  try {
    const nowIsrael = toIsraelDatetime(new Date());
    return await authorizedPhoneRepo.findAll(nowIsrael);
  } catch (error) {
    rethrowAsAppError(error);
  }
}

export async function getById(id) {
  try {
    const record = await authorizedPhoneRepo.findById(id);
    if (!record) {
      throw new AppError({
        statusCode: 404,
        code: "AUTH_PHONE_NOT_FOUND",
        message: "טלפון מורשה לא נמצא",
      });
    }
    return record;
  } catch (error) {
    rethrowAsAppError(error);
  }
}

export async function create(payload, userId) {
  try {
    const normalized = normalizePhone(payload);
    const fields = validatePhone(normalized.phone);
    if (Object.keys(fields).length > 0) {
      throw new AppError({
        statusCode: 400,
        code: "VALIDATION_ERROR",
        message: "ערכים לא תקינים",
        fields,
      });
    }

    // מספר קיים (גם פגי תוקף) — מחזירים phone_id כדי שהלקוח יפתח גרנט חדש
    const existing = await authorizedPhoneRepo.findByPhone(normalized.phone);
    if (existing) {
      throw new AppError({
        statusCode: 409,
        code: "PHONE_ALREADY_EXISTS",
        message: "מספר טלפון זה כבר קיים במערכת",
        details: { phone_id: existing.id },
      });
    }

    const id = await authorizedPhoneRepo.insert({ ...normalized, created_by: userId ?? null });
    return await authorizedPhoneRepo.findById(id);
  } catch (error) {
    rethrowAsAppError(error);
  }
}

export async function update(id, payload, userId) {
  try {
    const existing = await getById(id);
    const normalized = normalizePhone(payload);

    const wantsPhone =
      typeof payload.phone === "string"
      && payload.phone.trim() !== ""
      && payload.phone.trim() !== existing.phone;

    let phoneToSave = existing.phone;
    if (wantsPhone) {
      const fields = validatePhone(normalized.phone);
      if (Object.keys(fields).length > 0) {
        throw new AppError({
          statusCode: 400,
          code: "VALIDATION_ERROR",
          message: "ערכים לא תקינים",
          fields,
        });
      }
      await assertNoPhoneUsage(id, { blockField: "phone" });
      const duplicate = await authorizedPhoneRepo.findByPhone(normalized.phone);
      if (duplicate && duplicate.id !== Number(id)) {
        throw new AppError({
          statusCode: 409,
          code: "PHONE_ALREADY_EXISTS",
          message: "מספר טלפון זה כבר קיים במערכת",
          details: { phone_id: duplicate.id },
        });
      }
      phoneToSave = normalized.phone;
    }

    const description =
      payload.description !== undefined
        ? normalized.description
        : existing.description;

    await authorizedPhoneRepo.update(id, {
      phone: phoneToSave,
      description,
      updated_by: userId ?? null,
    });
    return await authorizedPhoneRepo.findById(id);
  } catch (error) {
    rethrowAsAppError(error);
  }
}

export async function getUsage(id) {
  try {
    await getById(id);
    return { has_usage: await phoneHasUsage(id) };
  } catch (error) {
    rethrowAsAppError(error);
  }
}

export async function deletePhone(id) {
  try {
    await getById(id);
    await assertNoPhoneUsage(id);
    await authorizedPhoneRepo.deleteById(id);
    return { deleted: true, id: Number(id) };
  } catch (error) {
    rethrowAsAppError(error);
  }
}

// ─── grants ──────────────────────────────────────────────────────────────────

export async function listGrants(phoneId) {
  try {
    await getById(phoneId);
    return await authorizedPhoneRepo.findGrantsByPhoneId(phoneId);
  } catch (error) {
    rethrowAsAppError(error);
  }
}

export async function createGrant(phoneId, { expires_at, valid_from }, userId) {
  try {
    await getById(phoneId);
    const nowIsrael = toIsraelDatetime(new Date());
    const nowMinute = israelDatetimeToMinute(nowIsrael);

    let validFromIsrael;
    const hasScheduledStart =
      valid_from != null && valid_from !== undefined && String(valid_from).trim() !== "";

    if (hasScheduledStart) {
      validFromIsrael = normalizeWallClockInput(valid_from, { field: "valid_from" });
      if (israelDatetimeToMinute(validFromIsrael) < nowMinute) {
        throw new AppError({
          statusCode: 400,
          code: "VALIDATION_ERROR",
          message: "ערכים לא תקינים",
          fields: { valid_from: "תאריך ההתחלה חייב להיות בעתיד" },
        });
      }
    } else {
      validFromIsrael = defaultValidFromNow(nowIsrael);
    }

    let expiresIsrael = null;
    if (expires_at != null && expires_at !== undefined && String(expires_at).trim() !== "") {
      expiresIsrael = normalizeWallClockInput(expires_at, { field: "expires_at" });
      if (israelDatetimeToMinute(expiresIsrael) <= israelDatetimeToMinute(validFromIsrael)) {
        throw new AppError({
          statusCode: 400,
          code: "VALIDATION_ERROR",
          message: "ערכים לא תקינים",
          fields: { expires_at: "שעת הסיום חייבת להיות אחרי תחילת ההרשאה" },
        });
      }
    }

    const openGrant = await authorizedPhoneRepo.findOpenGrant(phoneId, nowIsrael);
    if (openGrant) {
      throw new AppError({
        statusCode: 409,
        code: "OPEN_GRANT_EXISTS",
        message: "קיים כבר חלון הרשאה שלא הסתיים למספר זה",
        details: { grant_id: openGrant.id },
      });
    }

    const id = await authorizedPhoneRepo.insertGrant({
      phone_id: phoneId,
      valid_from: validFromIsrael,
      expires_at: expiresIsrael,
      created_by: userId ?? null,
    });
    return await authorizedPhoneRepo.findGrantById(id);
  } catch (error) {
    rethrowAsAppError(error);
  }
}

export async function updateGrant(phoneId, grantId, { expires_at, valid_from }) {
  try {
    const grant = await authorizedPhoneRepo.findGrantById(grantId);
    if (!grant) {
      throw new AppError({
        statusCode: 404,
        code: "GRANT_NOT_FOUND",
        message: "חלון הרשאה לא נמצא",
      });
    }
    if (grant.phone_id !== Number(phoneId)) {
      throw new AppError({
        statusCode: 400,
        code: "GRANT_PHONE_MISMATCH",
        message: "חלון ההרשאה אינו שייך לטלפון זה",
      });
    }

    const nowMinute = israelDatetimeToMinute(toIsraelDatetime(new Date()));
    const grantIsFuture = israelDatetimeToMinute(grant.valid_from) > nowMinute;
    // expires_at exclusive: grant פג כש-expires_at <= now. הרשאה שפגה היא בלתי-ניתנת-לעריכה
    // כדי למנוע "הפעלה מחדש בדלת אחורית" דרך הצבת expires_at עתידי על grant ישן.
    const grantIsEnded =
      grant.expires_at != null && israelDatetimeToMinute(grant.expires_at) <= nowMinute;

    if (grantIsEnded) {
      throw new AppError({
        statusCode: 409,
        code: "GRANT_ALREADY_ENDED",
        message: "לא ניתן לערוך הרשאה שכבר פגה",
      });
    }

    let newValidFrom = grant.valid_from;
    const wantsValidFrom =
      valid_from !== undefined && valid_from !== null && String(valid_from).trim() !== "";
    if (wantsValidFrom) {
      if (!grantIsFuture) {
        throw new AppError({
          statusCode: 409,
          code: "GRANT_NOT_FUTURE",
          message: "לא ניתן לשנות שעת התחלה של הרשאה שכבר החלה",
          fields: { valid_from: "ההרשאה כבר החלה" },
        });
      }
      newValidFrom = normalizeWallClockInput(valid_from, { field: "valid_from" });
      if (israelDatetimeToMinute(newValidFrom) < nowMinute) {
        throw new AppError({
          statusCode: 400,
          code: "VALIDATION_ERROR",
          message: "ערכים לא תקינים",
          fields: { valid_from: "תאריך ההתחלה חייב להיות בעתיד" },
        });
      }
    }

    const newExpiresAt =
      expires_at === undefined
        ? grant.expires_at
        : expires_at === null
          ? null
          : normalizeWallClockInput(expires_at, { field: "expires_at" });

    // < ולא <= : מאפשר expires_at == valid_from עבור "נתק כעת" (now באותה דקה של valid_from).
    // לפי המודל expires_at exclusive, כך שה-grant מיד פג תוקף - תוצאה רצויה.
    if (
      newExpiresAt != null &&
      israelDatetimeToMinute(newExpiresAt) < israelDatetimeToMinute(newValidFrom)
    ) {
      throw new AppError({
        statusCode: 400,
        code: "VALIDATION_ERROR",
        message: "ערכים לא תקינים",
        fields: { expires_at: "שעת הסיום חייבת להיות אחרי תחילת ההרשאה" },
      });
    }

    await authorizedPhoneRepo.updateGrant(grantId, {
      valid_from: newValidFrom,
      expires_at: newExpiresAt,
    });
    return await authorizedPhoneRepo.findGrantById(grantId);
  } catch (error) {
    rethrowAsAppError(error);
  }
}

export async function deleteGrant(phoneId, grantId) {
  try {
    const grant = await authorizedPhoneRepo.findGrantById(grantId);
    if (!grant) {
      throw new AppError({
        statusCode: 404,
        code: "GRANT_NOT_FOUND",
        message: "חלון הרשאה לא נמצא",
      });
    }
    if (grant.phone_id !== Number(phoneId)) {
      throw new AppError({
        statusCode: 400,
        code: "GRANT_PHONE_MISMATCH",
        message: "חלון ההרשאה אינו שייך לטלפון זה",
      });
    }
    const nowMinute = israelDatetimeToMinute(toIsraelDatetime(new Date()));
    if (israelDatetimeToMinute(grant.valid_from) <= nowMinute) {
      throw new AppError({
        statusCode: 409,
        code: "GRANT_NOT_FUTURE",
        message: "לא ניתן לבטל הרשאה שכבר החלה",
      });
    }
    await authorizedPhoneRepo.deleteGrant(grantId);
    return { deleted: true };
  } catch (error) {
    rethrowAsAppError(error);
  }
}
