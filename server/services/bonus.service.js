import { randomUUID } from "node:crypto";
import * as bonusRepo from "../repositories/bonus.repository.js";
import * as attendanceService from "./attendance.service.js";
import * as reminderService from "./reminder.service.js";
import * as avreichService from "./avreich.service.js";
import db from "../config/database.js";
import { AppError } from "../utils/AppError.js";
import { rethrowAsAppError } from "../utils/dbError.mapper.js";
import { addDaysIso, normalizeToWeekThursday } from "../utils/time.js";

// ────────────────────────────────────────────────────────────────
// Constants & helpers
// ────────────────────────────────────────────────────────────────

const VALID_FREQUENCIES = ["daily", "weekly", "monthly", "one_time"];
const VALID_SCOPES = ["per_avreich", "per_seder"];
const VALID_VALUE_TYPES = ["boolean", "select"];

/**
 * חישוב 4 שדות period מתאריך לפי frequency.
 * Convention (תואם UNIQUE ב-DB):
 *  - daily:    year + month + day, week=0
 *  - weekly:   year + month + week (ceil(day/7) → 1..5), day=0
 *              התאריך מנורמל קודם לחמישי של שבוע הלוח (א'-ש') —
 *              כלומר שישי/שבת שייכים לשבוע העבודה ה**קודם** (ראו normalizeToWeekThursday).
 *  - monthly:  year + month, day=0, week=0
 *  - one_time: 0,0,0,0
 */
function computePeriodFields(frequency, date) {
  if (typeof date !== "string" || date.length < 10) {
    throw new AppError({
      statusCode: 400,
      code: "VALIDATION_ERROR",
      message: "פורמט תאריך לא תקין",
      fields: { date: 'חייב להיות "YYYY-MM-DD"' },
    });
  }

  // weekly: עיגון לחמישי של שבוע הלוח לפני חישוב period_*
  // (שישי/שבת ייפלו על החמישי הקודם → שבוע העבודה הקודם).
  const effectiveDate = frequency === "weekly" ? normalizeToWeekThursday(date) : date;

  const [yStr, mStr, dStr] = effectiveDate.slice(0, 10).split("-");
  const year = Number(yStr);
  const month = Number(mStr);
  const day = Number(dStr);

  if (!year || !month || !day) {
    throw new AppError({
      statusCode: 400,
      code: "VALIDATION_ERROR",
      message: "פורמט תאריך לא תקין",
      fields: { date: 'חייב להיות "YYYY-MM-DD"' },
    });
  }

  switch (frequency) {
    case "daily":
      return { period_year: year, period_month: month, period_day: day, period_week: 0 };
    case "weekly":
      return {
        period_year: year,
        period_month: month,
        period_day: 0,
        period_week: Math.ceil(day / 7),
      };
    case "monthly":
      return { period_year: year, period_month: month, period_day: 0, period_week: 0 };
    case "one_time":
      return { period_year: 0, period_month: 0, period_day: 0, period_week: 0 };
    default:
      throw new AppError({
        statusCode: 400,
        code: "VALIDATION_ERROR",
        message: `frequency לא תקין: ${frequency}`,
      });
  }
}

/**
 * מחזיר רשימת ה-period tuples של בונוסים שבועיים שמכוסים על-ידי טווח תאריכים.
 * לכל יום בטווח [from..to] מחושב החמישי-עוגן שלו, וכל עוגן ייחודי
 * הופך ל-tuple (year, month, week). מיועד לשאילתות summary שצריכות
 * לשלוף את כל הדיווחים השבועיים שנופלים בטווח התצוגה.
 */
function computeWeeklyPeriodsInRange(from, to) {
  const periods = new Map(); // key=`y-m-w` → { year, month, week }
  let cur = from;
  while (cur <= to) {
    const thursday = normalizeToWeekThursday(cur);
    const [yStr, mStr, dStr] = thursday.split("-");
    const year = Number(yStr);
    const month = Number(mStr);
    const day = Number(dStr);
    const week = Math.ceil(day / 7);
    const key = `${year}-${month}-${week}`;
    if (!periods.has(key)) {
      periods.set(key, { year, month, week });
    }
    const d = new Date(`${cur}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + 1);
    cur = d.toISOString().slice(0, 10);
  }
  return [...periods.values()];
}

/**
 * מחזיר רשימת חודשי period שמכוסים על-ידי טווח תאריכים.
 * משמש summary שיכול להיקרא גם לטווח שבועי שחוצה חודש.
 */
function computeMonthlyPeriodsInRange(from, to) {
  const periods = new Map(); // key=`y-m` → { year, month }
  let cur = from;
  while (cur <= to) {
    const [yStr, mStr] = cur.split("-");
    const year = Number(yStr);
    const month = Number(mStr);
    const key = `${year}-${month}`;
    if (!periods.has(key)) {
      periods.set(key, { year, month });
    }
    const d = new Date(`${cur}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + 1);
    cur = d.toISOString().slice(0, 10);
  }
  return [...periods.values()];
}

// ────────────────────────────────────────────────────────────────
// Reads (used by attendance.service + UI)
// ────────────────────────────────────────────────────────────────

/**
 * בונוסים פעילים לסדר נתון, עם options ל-select. סינון אופציונלי לפי frequency.
 * משמש שירותים אחרים (attendance.service מעביר { frequency: 'daily' }).
 */
export async function getAvailableForSeder(sederId, { frequency } = {}) {
  try {
    const bonuses = await bonusRepo.findActiveBonusesForSeder(sederId, { frequency });
    if (!bonuses.length) return [];

    const allOptions = await bonusRepo.findOptionsForBonusTypes(
      bonuses.map((b) => b.id),
    );

    const optionsByTypeId = new Map();
    for (const opt of allOptions) {
      const list = optionsByTypeId.get(opt.bonus_type_id) ?? [];
      list.push({ value: opt.value, label: opt.label });
      optionsByTypeId.set(opt.bonus_type_id, list);
    }

    return bonuses.map((b) => ({
      code: b.code,
      name: b.name,
      frequency: b.frequency,
      scope: b.scope,
      value_type: b.value_type,
      display_order: b.display_order,
      options: optionsByTypeId.get(b.id) ?? [],
    }));
  } catch (error) {
    rethrowAsAppError(error);
  }
}

/**
 * דיווחים יומיים (frequency='daily' בלבד) לקבוצת אברכים בתאריך נתון.
 * המבנה החוזר: { avreich_id, session_id, seder_id, value, bonus_code, scope }
 */
export async function getDailyReportsForAvreichim(date, avreichIds) {
  try {
    return await bonusRepo.findDailyReportsForAvreichim(date, avreichIds);
  } catch (error) {
    rethrowAsAppError(error);
  }
}

/**
 * דיווחים יומיים לקבוצת אברכים בטווח תאריכים, מסונן לסדר נתון לפי scope:
 *  - per_seder: רק דיווחים של ה-seder הזה.
 *  - per_avreich: cross-seder (כל הסדרים).
 * משמש את `GET /api/attendance/summary` להצגת בונוסים יומיים בתת-שורות.
 * המבנה החוזר: { avreich_id, report_date, value, bonus_code, scope, seder_id }
 */
export async function getDailyReportsInRange(sederId, from, to, avreichIds) {
  try {
    if (!avreichIds || !avreichIds.length) return [];
    return await bonusRepo.findDailyReportsInRange(sederId, from, to, avreichIds);
  } catch (error) {
    rethrowAsAppError(error);
  }
}

/**
 * דיווחים שבועיים לקבוצת אברכים, עבור כל ה-periods שמכוסים על-ידי [from..to].
 * המסנון לפי scope זהה ל-getDailyReportsInRange.
 * המבנה החוזר: { avreich_id, value, bonus_code, scope, period_year, period_month, period_week, seder_id }
 */
export async function getWeeklyReportsInRange(sederId, from, to, avreichIds) {
  try {
    if (!avreichIds || !avreichIds.length) return [];
    const periods = computeWeeklyPeriodsInRange(from, to);
    if (!periods.length) return [];
    return await bonusRepo.findWeeklyReportsForPeriods(sederId, avreichIds, periods);
  } catch (error) {
    rethrowAsAppError(error);
  }
}

/**
 * דיווחים חודשיים לקבוצת אברכים, עבור כל החודשים שמכוסים על-ידי [from..to].
 * המבנה החוזר: { avreich_id, value, bonus_code, scope, period_year, period_month, seder_id }
 */
export async function getMonthlyReportsInRange(sederId, from, to, avreichIds) {
  try {
    if (!avreichIds || !avreichIds.length) return [];
    const periods = computeMonthlyPeriodsInRange(from, to);
    if (!periods.length) return [];
    return await bonusRepo.findMonthlyReportsForPeriods(sederId, avreichIds, periods);
  } catch (error) {
    rethrowAsAppError(error);
  }
}

// ────────────────────────────────────────────────────────────────
// Activity-period range per frequency (לבדיקת פעילות אברך)
// ────────────────────────────────────────────────────────────────

/**
 * טווח התקופה שמתארת frequency נתון, לצורך בדיקת חפיפה עם תקופות פעילות אברך.
 *
 *  - daily / one_time → היום עצמו
 *  - weekly  → ראשון–שבת של שבוע הלוח (עוגן לחמישי כמו normalizeToWeekThursday)
 *  - monthly → תחילת–סוף החודש
 *
 * חשבון UTC טהור (T00:00:00Z) — תואם לדפוס של normalizeToWeekThursday ושאר ה-utils
 * → ללא תלות ב-process TZ.
 */
function bonusPeriodRange(frequency, dateStr) {
  if (frequency === "daily" || frequency === "one_time") {
    return { from: dateStr, to: dateStr };
  }

  if (frequency === "weekly") {
    const thursday = normalizeToWeekThursday(dateStr);
    return {
      from: addDaysIso(thursday, -4), // ראשון
      to: addDaysIso(thursday, 2),    // שבת
    };
  }

  if (frequency === "monthly") {
    const head = dateStr.slice(0, 10);
    const [yStr, mStr] = head.split("-");
    const y = Number(yStr);
    const m = Number(mStr);
    const from = `${head.slice(0, 7)}-01`;
    // יום אחרון בחודש — מ-1 בחודש הבא חיסור יום, UTC arithmetic
    const nextMonthFirst = m === 12
      ? `${y + 1}-01-01`
      : `${y}-${String(m + 1).padStart(2, "0")}-01`;
    const to = addDaysIso(nextMonthFirst, -1);
    return { from, to };
  }

  throw new AppError({
    statusCode: 400,
    code: "VALIDATION_ERROR",
    message: `frequency לא תקין: ${frequency}`,
  });
}

// ────────────────────────────────────────────────────────────────
// Reporting (POST/DELETE /api/bonus-reports)
// ────────────────────────────────────────────────────────────────

/**
 * דיווח תוספת לאברך.
 * סדר ולידציות:
 *  1. שדות חובה.
 *  2. סוג התוספת קיים ופעיל.
 *  3. scope=per_seder ⇒ seder_id חובה + seder_bonus_types פעיל.
 *  4. value תואם ל-value_type.
 *  5. frequency=daily ⇒ דרוש session נוכחות (אברך+סדר+תאריך).
 *  6. אכיפת ייחודיות (אברך+תוספת+seder+תקופה) — דרך ה-UNIQUE ב-DB.
 *
 * הערה: ה-UNIQUE מטופל ב-upsert (ON DUPLICATE KEY UPDATE) — דיווח חוזר
 * באותה תקופה מעדכן את ה-value (לא נופל).
 */
export async function reportBonus(
  { avreich_id, seder_id, date, bonus_code, value },
  userId,
) {
  try {
    if (!avreich_id || !date || !bonus_code) {
      throw new AppError({
        statusCode: 400,
        code: "VALIDATION_ERROR",
        message: "חסרים שדות חובה",
      });
    }

    const bonusType = await bonusRepo.findBonusTypeByCode(bonus_code);
    if (!bonusType) {
      throw new AppError({
        statusCode: 404,
        code: "BONUS_NOT_FOUND",
        message: "סוג התוספת לא נמצא",
        fields: { bonus_code: "סוג התוספת לא קיים במערכת" },
      });
    }

    // ולידציית פעילות אברך לפי frequency:
    //  - daily   → אברך היה פעיל באותו יום
    //  - weekly/monthly → תקופת פעילות חופפת לטווח התקופה (לפחות יום אחד)
    //  - one_time → פעיל היום (דיווח חד-פעמי = מצב נוכחי)
    if (bonusType.frequency === "daily") {
      await avreichService.assertActiveOnDate(avreich_id, date);
    } else if (
      bonusType.frequency === "weekly" ||
      bonusType.frequency === "monthly"
    ) {
      const { from, to } = bonusPeriodRange(bonusType.frequency, date);
      await avreichService.assertActiveForPeriod(avreich_id, from, to);
    } else if (bonusType.frequency === "one_time") {
      await avreichService.assertAvreichActive(avreich_id);
    }

    // ולידציית seder_id לפי scope
    if (bonusType.scope === "per_seder") {
      if (!seder_id) {
        throw new AppError({
          statusCode: 400,
          code: "VALIDATION_ERROR",
          message: "תוספת זו דורשת שיוך לסדר",
          fields: { seder_id: "שדה חובה לתוספת per_seder" },
        });
      }
      const link = await bonusRepo.findSederBonusLink(seder_id, bonusType.id);
      if (!link) {
        throw new AppError({
          statusCode: 400,
          code: "VALIDATION_ERROR",
          message: "התוספת לא זמינה בסדר זה",
          fields: { bonus_code: "התוספת לא זמינה בסדר זה" },
        });
      }
    }

    // ולידציית value לפי value_type
    if (bonusType.value_type === "select") {
      if (!value) {
        throw new AppError({
          statusCode: 400,
          code: "VALIDATION_ERROR",
          message: "חובה לבחור ערך עבור תוספת זו",
          fields: { value: "חובה לבחור ערך" },
        });
      }
      const options = await bonusRepo.findOptionsForBonusTypes([bonusType.id]);
      const validValues = options.map((o) => o.value);
      if (!validValues.includes(value)) {
        throw new AppError({
          statusCode: 400,
          code: "VALIDATION_ERROR",
          message: "הערך שנבחר אינו חוקי",
          fields: { value: "ערך לא חוקי" },
        });
      }
    } else if (value != null) {
      throw new AppError({
        statusCode: 400,
        code: "VALIDATION_ERROR",
        message: "תוספת זו לא מקבלת ערך",
        fields: { value: "בונוס זה לא מקבל ערך" },
      });
    }

    // session check רק ל-daily
    let sessionId = null;
    if (bonusType.frequency === "daily") {
      if (!seder_id) {
        throw new AppError({
          statusCode: 400,
          code: "VALIDATION_ERROR",
          message: "תוספת יומית דורשת שיוך לסדר",
          fields: { seder_id: "שדה חובה לתוספת יומית" },
        });
      }
      const session = await attendanceService.getSessionByKey(
        avreich_id,
        seder_id,
        date,
      );
      if (!session) {
        throw new AppError({
          statusCode: 400,
          code: "VALIDATION_ERROR",
          message: "חייבת להיות נוכחות בסדר לפני דיווח תוספת",
          fields: { avreich_id: "אין session נוכחות לאברך בסדר הזה ביום הזה" },
        });
      }
      sessionId = session.id;
    }

    const period = computePeriodFields(bonusType.frequency, date);
    const storedSederId = bonusType.scope === "per_seder" ? seder_id : null;

    await bonusRepo.upsertReport({
      avreich_id,
      session_id: sessionId,
      bonus_type_id: bonusType.id,
      seder_id: storedSederId,
      report_date: date,
      ...period,
      value: value ?? null,
      updated_by: userId,
    });
  } catch (error) {
    rethrowAsAppError(error);
  }
}

/**
 * הסרת דיווח תוספת. idempotent.
 * השרת מחשב period_* + seder_id יעד לפי frequency+scope של הבונוס.
 */
export async function removeBonus({ avreich_id, bonus_code, date, seder_id }) {
  try {
    if (!avreich_id || !bonus_code || !date) {
      throw new AppError({
        statusCode: 400,
        code: "VALIDATION_ERROR",
        message: "חסרים שדות חובה",
      });
    }

    const bonusType = await bonusRepo.findBonusTypeByCode(bonus_code);
    if (!bonusType) {
      throw new AppError({
        statusCode: 404,
        code: "BONUS_NOT_FOUND",
        message: "סוג התוספת לא נמצא",
      });
    }

    if (bonusType.scope === "per_seder" && !seder_id) {
      throw new AppError({
        statusCode: 400,
        code: "VALIDATION_ERROR",
        message: "מחיקת תוספת per_seder דורשת seder_id",
        fields: { seder_id: "שדה חובה" },
      });
    }

    const period = computePeriodFields(bonusType.frequency, date);
    const storedSederId = bonusType.scope === "per_seder" ? seder_id : null;

    await bonusRepo.deleteReportByKey({
      avreich_id,
      bonus_type_id: bonusType.id,
      seder_id: storedSederId,
      ...period,
    });
  } catch (error) {
    rethrowAsAppError(error);
  }
}

// ────────────────────────────────────────────────────────────────
// Bonus types CRUD (admin)
// ────────────────────────────────────────────────────────────────

function validateBonusTypeBasics({
  code,
  name,
  frequency,
  scope,
  value_type,
  isUpdate = false,
}) {
  const fields = {};

  if (!isUpdate || code !== undefined) {
    if (!code || typeof code !== "string" || !code.trim()) {
      fields.code = "שדה חובה";
    } else if (!/^[a-z0-9_]+$/.test(code.trim())) {
      fields.code = "code יכול להכיל רק אותיות קטנות, ספרות וקו תחתון";
    }
  }
  if (!isUpdate || name !== undefined) {
    if (!name || typeof name !== "string" || !name.trim()) {
      fields.name = "שדה חובה";
    }
  }
  if (!isUpdate || frequency !== undefined) {
    if (!VALID_FREQUENCIES.includes(frequency)) {
      fields.frequency = `חייב להיות אחד מ-${VALID_FREQUENCIES.join("/")}`;
    }
  }
  if (!isUpdate || scope !== undefined) {
    if (!VALID_SCOPES.includes(scope)) {
      fields.scope = `חייב להיות אחד מ-${VALID_SCOPES.join("/")}`;
    }
  }
  if (!isUpdate || value_type !== undefined) {
    if (!VALID_VALUE_TYPES.includes(value_type)) {
      fields.value_type = `חייב להיות אחד מ-${VALID_VALUE_TYPES.join("/")}`;
    }
  }

  if (Object.keys(fields).length) {
    throw new AppError({
      statusCode: 400,
      code: "VALIDATION_ERROR",
      message: "ערכים לא תקינים",
      fields,
    });
  }
}

function validateOptionsForValueType(value_type, options) {
  if (value_type === "select") {
    if (!Array.isArray(options) || options.length === 0) {
      throw new AppError({
        statusCode: 400,
        code: "VALIDATION_ERROR",
        message: "תוספת מסוג select חייבת לכלול לפחות אופציה אחת",
        fields: { options: "חייב לכלול לפחות אופציה אחת" },
      });
    }
    const seen = new Set();
    for (const o of options) {
      if (!o?.value || typeof o.value !== "string" || !o.value.trim()) {
        throw new AppError({
          statusCode: 400,
          code: "VALIDATION_ERROR",
          message: "כל אופציה חייבת value",
          fields: { options: "value הוא שדה חובה לכל אופציה" },
        });
      }
      if (!o.label || typeof o.label !== "string" || !o.label.trim()) {
        throw new AppError({
          statusCode: 400,
          code: "VALIDATION_ERROR",
          message: "כל אופציה חייבת label",
          fields: { options: "label הוא שדה חובה לכל אופציה" },
        });
      }
      const v = o.value.trim();
      if (seen.has(v)) {
        throw new AppError({
          statusCode: 400,
          code: "VALIDATION_ERROR",
          message: `אופציה כפולה: ${v}`,
          fields: { options: `value חייב להיות ייחודי (כפילות: ${v})` },
        });
      }
      seen.add(v);
    }
  } else if (Array.isArray(options) && options.length > 0) {
    throw new AppError({
      statusCode: 400,
      code: "VALIDATION_ERROR",
      message: "תוספת מסוג boolean לא יכולה לכלול אופציות",
      fields: { options: "תוספת boolean לא יכולה לכלול אופציות" },
    });
  }
}

function normalizeOptions(options) {
  if (!Array.isArray(options)) return [];
  return options.map((o) => ({
    value: o.value.trim(),
    label: o.label.trim(),
    display_order: o.display_order ?? 0,
    is_active: o.is_active !== false,
  }));
}

/**
 * וולידציה למודל position שמגיע מה-client.
 * מקבל אחד מ:
 *  - { type: 'start' }
 *  - { type: 'end' }
 *  - { type: 'after', after_id: number }
 */
function validatePosition(position) {
  if (!position || typeof position !== "object") {
    throw new AppError({
      statusCode: 400,
      code: "VALIDATION_ERROR",
      message: "position לא תקין",
      fields: { position: "חייב להיות אובייקט" },
    });
  }
  if (!["start", "end", "after"].includes(position.type)) {
    throw new AppError({
      statusCode: 400,
      code: "VALIDATION_ERROR",
      message: "position.type לא תקין",
      fields: { position: "type חייב להיות start/end/after" },
    });
  }
  if (position.type === "after" && !Number.isInteger(position.after_id)) {
    throw new AppError({
      statusCode: 400,
      code: "VALIDATION_ERROR",
      message: "position.after_id חסר",
      fields: { position: "after_id חייב להיות מספר" },
    });
  }
}

/**
 * מסדר את כל הבונוסים מחדש כך ש-bonusTypeId יוצב במיקום שתואם ל-position,
 * ומעדכן display_order של כולם ל-0..n-1 בתוך transaction.
 */
async function applyPosition(bonusTypeId, position) {
  validatePosition(position);
  const allIds = await bonusRepo.findBonusTypeIdsOrdered();
  const filtered = allIds.filter((id) => id !== bonusTypeId);

  let insertIndex;
  if (position.type === "start") {
    insertIndex = 0;
  } else if (position.type === "end") {
    insertIndex = filtered.length;
  } else {
    const afterIdx = filtered.indexOf(position.after_id);
    if (afterIdx === -1) {
      throw new AppError({
        statusCode: 400,
        code: "VALIDATION_ERROR",
        message: "after_id לא נמצא ברשימת הבונוסים",
        fields: { position: "after_id לא תקין" },
      });
    }
    insertIndex = afterIdx + 1;
  }

  filtered.splice(insertIndex, 0, bonusTypeId);
  await bonusRepo.renumberBonusTypeDisplayOrders(filtered);
}

export async function listBonusTypes() {
  try {
    return await bonusRepo.findAllBonusTypes();
  } catch (error) {
    rethrowAsAppError(error);
  }
}

export async function getBonusType(id) {
  try {
    const found = await bonusRepo.findBonusTypeById(id);
    if (!found) {
      throw new AppError({
        statusCode: 404,
        code: "BONUS_TYPE_NOT_FOUND",
        message: "סוג התוספת לא נמצא",
      });
    }
    // העשרה ב-reminder data (רק לבונוסים שבועיים/חודשיים).
    const reminder =
      found.frequency === "weekly" || found.frequency === "monthly"
        ? await reminderService.getStreamForBonus(found.id)
        : null;
    return { ...found, reminder };
  } catch (error) {
    rethrowAsAppError(error);
  }
}

export async function createBonusType(payload, userId) {
  const {
    name,
    description,
    frequency,
    scope,
    value_type,
    display_order,
    is_active,
    options,
    sedarim_ids,
    position,
    reminder_enabled,
    reminder_day,
    reminder_period_target,
  } = payload ?? {};

  const finalCode = `bonus_${randomUUID().slice(0, 8)}`;

  // ולידציות שאינן דורשות DB — מבוצעות לפני פתיחת חיבור
  try {
    validateBonusTypeBasics({ code: finalCode, name, frequency, scope, value_type });
    validateOptionsForValueType(value_type, options);

    if (sedarim_ids !== undefined && !Array.isArray(sedarim_ids)) {
      throw new AppError({
        statusCode: 400,
        code: "VALIDATION_ERROR",
        message: "sedarim_ids חייב להיות מערך",
        fields: { sedarim_ids: "חייב להיות מערך" },
      });
    }
  } catch (error) {
    rethrowAsAppError(error);
  }

  // טרנזקציה אטומית: bonus + reminder stream + schedule (אם רלוונטי).
  const conn = await db.getConnection();
  let newId;
  try {
    await conn.beginTransaction();

    newId = await bonusRepo.createBonusTypeWithRelations(
      {
        code: finalCode,
        name: name.trim(),
        description: description?.trim() || null,
        frequency,
        scope,
        value_type,
        display_order,
        is_active,
        options: normalizeOptions(options),
        sederIds: sedarim_ids ?? [],
        userId,
      },
      conn,
    );

    // יצירת stream + schedule רק לבונוסים שבועיים/חודשיים (אחרת no-op).
    await reminderService.createDefaultStreamForBonus(
      newId,
      frequency,
      {
        reminder_enabled,
        reminder_day,
        reminder_period_target,
      },
      conn,
    );

    await conn.commit();
  } catch (error) {
    await conn.rollback();
    rethrowAsAppError(error);
  } finally {
    conn.release();
  }

  // applyPosition נשאר בטרנזקציה נפרדת (התנהגות קיימת); אם נכשל — הבונוס כבר קיים
  // והקוד הקיים משאיר זאת לטיפול ידני.
  try {
    if (position !== undefined) {
      await applyPosition(newId, position);
    }
    return await getBonusType(newId);
  } catch (error) {
    rethrowAsAppError(error);
  }
}

export async function updateBonusType(id, payload, userId) {
  try {
    const existing = await bonusRepo.findBonusTypeById(id);
    if (!existing) {
      throw new AppError({
        statusCode: 404,
        code: "BONUS_TYPE_NOT_FOUND",
        message: "סוג התוספת לא נמצא",
      });
    }

    validateBonusTypeBasics({ ...payload, isUpdate: true });

    // חסימת שינוי frequency/scope/value_type אם קיימים דיווחים (שומר על קוהרנטיות נתונים)
    const wantsFreqChange =
      payload.frequency !== undefined && payload.frequency !== existing.frequency;
    const wantsScopeChange =
      payload.scope !== undefined && payload.scope !== existing.scope;
    const wantsValueTypeChange =
      payload.value_type !== undefined && payload.value_type !== existing.value_type;

    if (wantsFreqChange || wantsScopeChange || wantsValueTypeChange) {
      const count = await bonusRepo.countReportsForBonusType(id);
      if (count > 0) {
        if (wantsFreqChange) {
          throw new AppError({
            statusCode: 409,
            code: "FREQUENCY_CHANGE_BLOCKED",
            message: "לא ניתן לשנות תדירות לתוספת שיש לה דיווחים",
            fields: { frequency: "לא ניתן לשנות — קיימים דיווחים" },
          });
        }
        if (wantsScopeChange) {
          throw new AppError({
            statusCode: 409,
            code: "SCOPE_CHANGE_BLOCKED",
            message: "לא ניתן לשנות scope לתוספת שיש לה דיווחים",
            fields: { scope: "לא ניתן לשנות — קיימים דיווחים" },
          });
        }
        throw new AppError({
          statusCode: 409,
          code: "VALUE_TYPE_CHANGE_BLOCKED",
          message: "לא ניתן לשנות סוג ערך לתוספת שיש לה דיווחים",
          fields: { value_type: "לא ניתן לשנות — קיימים דיווחים" },
        });
      }
    }

    const fields = {};
    const allowed = [
      "name",
      "description",
      "frequency",
      "scope",
      "value_type",
      "display_order",
      "is_active",
    ];
    for (const key of allowed) {
      if (payload[key] === undefined) continue;
      if (key === "description") {
        fields[key] = payload[key]?.trim() || null;
      } else if (typeof payload[key] === "string") {
        fields[key] = payload[key].trim();
      } else {
        fields[key] = payload[key];
      }
    }

    if (Object.keys(fields).length > 0) {
      // שינוי frequency ללא דיווחים → טרנזקציה אטומית עם איפוס הזרם.
      // החסימה במקרה של דיווחים כבר רצה למעלה (FREQUENCY_CHANGE_BLOCKED),
      // לכן בנקודה זו אנו יודעים שאם wantsFreqChange=true גם count=0.
      if (wantsFreqChange) {
        const conn = await db.getConnection();
        try {
          await conn.beginTransaction();
          await bonusRepo.updateBonusType(id, fields, userId, conn);
          await reminderService.resetStreamForBonus(
            id,
            payload.frequency,
            { reminder_period_target: "current" },
            conn,
          );
          await conn.commit();
        } catch (err) {
          await conn.rollback();
          throw err;
        } finally {
          conn.release();
        }
      } else {
        await bonusRepo.updateBonusType(id, fields, userId);
      }
    }

    if (payload.position !== undefined) {
      await applyPosition(id, payload.position);
    }

    return await bonusRepo.findBonusTypeById(id);
  } catch (error) {
    rethrowAsAppError(error);
  }
}

/**
 * מחיקה: hard אם אין דיווחים, אחרת soft (is_active=0).
 * החזרה: { id, deleted: 'hard' | 'soft', reports_count? }.
 */
export async function deleteBonusType(id, userId) {
  try {
    const existing = await bonusRepo.findBonusTypeById(id);
    if (!existing) {
      throw new AppError({
        statusCode: 404,
        code: "BONUS_TYPE_NOT_FOUND",
        message: "סוג התוספת לא נמצא",
      });
    }

    const count = await bonusRepo.countReportsForBonusType(id);
    if (count > 0) {
      // soft delete — ה-stream נשאר ב-DB אבל מסונן מ-list (is_active=0).
      await bonusRepo.softDeleteBonusType(id, userId);
      return { id, deleted: "soft", reports_count: count };
    }

    // hard delete: FK של reminder_streams.bonus_type_id הוא RESTRICT, לכן
    // חייבים למחוק את ה-stream קודם בטרנזקציה משותפת.
    // שורות reminder_schedule נופלות אוטומטית ב-CASCADE.
    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();
      await reminderService.deleteStreamForBonus(id, conn);
      await bonusRepo.hardDeleteBonusType(id, conn);
      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
    return { id, deleted: "hard" };
  } catch (error) {
    rethrowAsAppError(error);
  }
}

export async function replaceOptions(bonusTypeId, options) {
  try {
    const existing = await bonusRepo.findBonusTypeById(bonusTypeId);
    if (!existing) {
      throw new AppError({
        statusCode: 404,
        code: "BONUS_TYPE_NOT_FOUND",
        message: "סוג התוספת לא נמצא",
      });
    }

    validateOptionsForValueType(existing.value_type, options);

    await bonusRepo.replaceBonusOptions(bonusTypeId, normalizeOptions(options));
    return await bonusRepo.findBonusTypeById(bonusTypeId);
  } catch (error) {
    rethrowAsAppError(error);
  }
}

export async function replaceSedarim(bonusTypeId, sederIds, userId) {
  try {
    const existing = await bonusRepo.findBonusTypeById(bonusTypeId);
    if (!existing) {
      throw new AppError({
        statusCode: 404,
        code: "BONUS_TYPE_NOT_FOUND",
        message: "סוג התוספת לא נמצא",
      });
    }

    if (!Array.isArray(sederIds)) {
      throw new AppError({
        statusCode: 400,
        code: "VALIDATION_ERROR",
        message: "seder_ids חייב להיות מערך",
        fields: { seder_ids: "חייב להיות מערך של מזהים" },
      });
    }

    // הסרת כפילויות, מסנן ערכים לא מספריים
    const cleanIds = [...new Set(sederIds.filter((x) => Number.isInteger(x) && x > 0))];

    await bonusRepo.replaceBonusSedarim(bonusTypeId, cleanIds, userId);
    return await bonusRepo.findBonusTypeById(bonusTypeId);
  } catch (error) {
    rethrowAsAppError(error);
  }
}
