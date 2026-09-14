import * as sederRepo from "../repositories/seder.repository.js";
import * as avreichService from "./avreich.service.js";
import { AppError } from "../utils/AppError.js";
import { rethrowAsAppError } from "../utils/dbError.mapper.js";
import { normalizeTimeField, timeToSeconds, todayInIsrael } from "../utils/time.js";

/**
 * נרמול זמני סדר ל-`HH:MM:SS` ואכיפת `start_time < end_time`.
 * משאיר שאר השדות ב-payload כפי שהם.
 */
function normalizeSederTimes(payload) {
  const result = { ...payload };
  if (payload.start_time !== undefined) {
    result.start_time = normalizeTimeField(payload.start_time, "start_time", "התחלה");
  }
  if (payload.end_time !== undefined) {
    result.end_time = normalizeTimeField(payload.end_time, "end_time", "סיום");
  }
  if (result.start_time !== undefined && result.end_time !== undefined) {
    if (timeToSeconds(result.start_time) >= timeToSeconds(result.end_time)) {
      throw new AppError({
        statusCode: 400,
        code: "VALIDATION_ERROR",
        message: "שעת ההתחלה חייבת להיות לפני שעת הסיום",
        fields: { end_time: "שעת הסיום חייבת להיות אחרי שעת ההתחלה" },
      });
    }
  }
  return result;
}

export async function list() {
  try {
    return await sederRepo.findAll(todayInIsrael());
  } catch (error) {
    rethrowAsAppError(error);
  }
}

export async function getById(id) {
  try {
    const seder = await sederRepo.findById(id);
    if (!seder) {
      throw new AppError({
        statusCode: 404,
        code: "SEDER_NOT_FOUND",
        message: "סדר לא נמצא",
      });
    }
    return seder;
  } catch (error) {
    rethrowAsAppError(error);
  }
}

export async function getAvreichim(sederId, { includeHistory = false } = {}) {
  try {
    await getById(sederId);
    return await sederRepo.findAvreichimBySederId(sederId, {
      includeHistory,
      today: todayInIsrael(),
    });
  } catch (error) {
    rethrowAsAppError(error);
  }
}

export async function create(payload) {
  try {
    const normalized = normalizeSederTimes(payload);
    const id = await sederRepo.insert(normalized);
    return await sederRepo.findById(id);
  } catch (error) {
    rethrowAsAppError(error);
  }
}

export async function update(id, payload) {
  try {
    await getById(id);
    const normalized = normalizeSederTimes(payload);
    await sederRepo.update(id, normalized);
    return await sederRepo.findById(id);
  } catch (error) {
    rethrowAsAppError(error);
  }
}

export async function deleteById(id) {
  try {
    await getById(id);
    await sederRepo.deleteById(id);
  } catch (error) {
    rethrowAsAppError(error);
  }
}

export async function upsertPolicy(sederId, payload) {
  try {
    await getById(sederId);
    await sederRepo.upsertPolicy(sederId, payload);
    return await sederRepo.findById(sederId);
  } catch (error) {
    rethrowAsAppError(error);
  }
}

function parseDate(value, fieldName) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new AppError({
      statusCode: 400,
      code: "VALIDATION_ERROR",
      message: "תאריך לא תקין",
      fields: { [fieldName]: "תאריך לא תקין (YYYY-MM-DD)" },
    });
  }
  return value;
}

async function assertNoOverlap(avreichId, sederId, validFrom, validTo, excludeId) {
  const overlap = await sederRepo.findOverlappingAssignment(
    avreichId, sederId, validFrom, validTo, excludeId,
  );
  if (overlap) {
    throw new AppError({
      statusCode: 409,
      code: "ASSIGNMENT_OVERLAP",
      message: "הטווח חופף שיוך קיים",
      details: { overlapping_id: overlap.id, valid_from: overlap.valid_from, valid_to: overlap.valid_to },
    });
  }
}

export async function assignAvreich(sederId, avreichId, validFrom) {
  try {
    await getById(sederId);
    await avreichService.assertAvreichActive(avreichId);
    const date = validFrom ? parseDate(validFrom, "valid_from") : todayInIsrael();

    const active = await sederRepo.findActiveAssignment(avreichId, sederId);
    if (active) {
      throw new AppError({
        statusCode: 409,
        code: "ASSIGNMENT_ALREADY_ACTIVE",
        message: "האברך כבר משויך לסדר הזה",
      });
    }

    await assertNoOverlap(avreichId, sederId, date, null);

    const id = await sederRepo.assignAvreich(sederId, avreichId, date);
    return { id, valid_from: date };
  } catch (error) {
    rethrowAsAppError(error);
  }
}

export async function unassignAvreich(sederId, avreichId, validTo) {
  try {
    const date = validTo ? parseDate(validTo, "valid_to") : todayInIsrael();

    const active = await sederRepo.findActiveAssignment(avreichId, sederId);
    if (!active) {
      throw new AppError({
        statusCode: 400,
        code: "ASSIGNMENT_NOT_ACTIVE",
        message: "השיוך כבר לא פעיל",
      });
    }

    const activeFrom = typeof active.valid_from === "string"
      ? active.valid_from.slice(0, 10)
      : active.valid_from;
    if (date < activeFrom) {
      throw new AppError({
        statusCode: 400,
        code: "ASSIGNMENT_INVALID_DATES",
        message: "תאריך סיום לא יכול להיות לפני תאריך ההתחלה",
        fields: { valid_to: "לא יכול להיות לפני תאריך ההתחלה" },
      });
    }

    const affected = await sederRepo.unassignAvreich(sederId, avreichId, date);
    if (affected === 0) {
      throw new AppError({
        statusCode: 404,
        code: "ASSIGNMENT_NOT_FOUND",
        message: "השיוך לא נמצא",
      });
    }
    return { valid_to: date };
  } catch (error) {
    rethrowAsAppError(error);
  }
}

export async function updateAssignment(sederId, assignmentId, { validFrom, validTo }) {
  try {
    await getById(sederId);

    const assignment = await sederRepo.findAssignmentById(assignmentId);
    if (!assignment || assignment.seder_id !== sederId) {
      throw new AppError({
        statusCode: 404,
        code: "ASSIGNMENT_NOT_FOUND",
        message: "השיוך לא נמצא",
      });
    }

    const newFrom = validFrom
      ? parseDate(validFrom, "valid_from")
      : (typeof assignment.valid_from === "string" ? assignment.valid_from.slice(0, 10) : assignment.valid_from);
    const newTo = validTo !== undefined
      ? (validTo === null ? null : parseDate(validTo, "valid_to"))
      : assignment.valid_to;

    if (newTo != null && newTo < newFrom) {
      throw new AppError({
        statusCode: 400,
        code: "ASSIGNMENT_INVALID_DATES",
        message: "תאריך סיום לא יכול להיות לפני תאריך ההתחלה",
        fields: { valid_to: "לא יכול להיות לפני תאריך ההתחלה" },
      });
    }

    await assertNoOverlap(assignment.avreich_id, sederId, newFrom, newTo, assignmentId);

    await sederRepo.updateAssignment(assignmentId, { validFrom: newFrom, validTo: newTo ?? null });
    return { id: assignmentId, valid_from: newFrom, valid_to: newTo };
  } catch (error) {
    rethrowAsAppError(error);
  }
}

export async function reactivateAvreich(sederId, avreichId, validFrom) {
  try {
    await getById(sederId);
    await avreichService.assertAvreichActive(avreichId);
    const date = validFrom ? parseDate(validFrom, "valid_from") : todayInIsrael();

    const active = await sederRepo.findActiveAssignment(avreichId, sederId);
    if (active) {
      throw new AppError({
        statusCode: 409,
        code: "ASSIGNMENT_ALREADY_ACTIVE",
        message: "האברך כבר משויך לסדר הזה",
      });
    }

    await assertNoOverlap(avreichId, sederId, date, null);

    const id = await sederRepo.assignAvreich(sederId, avreichId, date);
    return { id, valid_from: date };
  } catch (error) {
    rethrowAsAppError(error);
  }
}

/**
 * נקודת הכניסה היחידה ל-`avreich.service.deactivate` לסגירת/מחיקת שיוכי אברך.
 * שומרת על כללי השכבות מ-server.mdc — service של דומיין X לא קורא ל-repo של דומיין Y.
 *
 * סדר הפעולות קריטי:
 *  1. DELETE שיוכים עתידיים (`valid_from > validTo`)
 *  2. UPDATE שיוכים פעילים (`SET valid_to = validTo WHERE valid_to IS NULL`)
 *
 * אם נסגור קודם, שיוך עתידי עם `valid_to IS NULL` עלול לקבל `valid_to < valid_from`.
 *
 * @param {object} conn — connection פעיל בטרנזקציה (חובה)
 * @param {number} avreichId
 * @param {string} validTo — "YYYY-MM-DD"
 * @returns {Promise<{ closed: number, deleted_future: number }>}
 */
export async function closeAndPurgeAssignmentsForAvreich(conn, avreichId, validTo) {
  const deletedFuture = await sederRepo.deleteFutureAssignments(avreichId, validTo, conn);
  const closed = await sederRepo.closeAllActiveAssignments(avreichId, validTo, conn);
  return { closed, deleted_future: deletedFuture };
}

/**
 * נקודת הכניסה החוצת-דומיין היחידה לרשימת הסדרים הפעילים (id, name, start_time, end_time).
 * דומיינים אחרים (למשל calendar) קוראים לפונקציה הזו במקום לגשת ל-seder.repository ישירות
 * (server-principles §5 — "ליבה ← ליבה" עובר service-to-service, לא repository-to-repository).
 */
export async function listActiveSedarimBasic() {
  return await sederRepo.findActiveBasic();
}

/**
 * כמו listActiveSedarimBasic אך כולל סדרים מושבתים. נקודת-כניסה חוצת-דומיין
 * (server-principles §5) עבור GET /api/calendar/patterns?include_inactive=true:
 * דף הסדר נפתח גם לסדר מושבת וצריך להציג ולערוך את ימי-הפעילות שלו.
 */
export async function listAllSedarimBasic() {
  return await sederRepo.findAllBasic();
}
