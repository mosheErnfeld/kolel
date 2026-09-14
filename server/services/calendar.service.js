import * as calendarRepo from "../repositories/calendar.repository.js";
import * as sederService from "./seder.service.js";
import { resolveDays } from "./calendar.resolver.js";
import {
  validatePeriodPayload,
  validatePatternPayload,
  validatePatternDaysPayload,
  validateDateParam,
  validateDaysRange,
  validateDayPayload,
  resolveOverrideHours,
} from "./calendar.validate.js";
import { AppError } from "../utils/AppError.js";
import { withTransaction } from "../utils/withTransaction.js";
import { todayInIsrael } from "../utils/time.js";

// ─── periods ────────────────────────────────────────────────────────────────

export async function listPeriods() {
  return await calendarRepo.findAllPeriods();
}

async function assertNoPeriodOverlap(startDate, endDate, excludeId, conn) {
  const overlap = await calendarRepo.findOverlappingPeriod(startDate, endDate, excludeId, conn);
  if (overlap) {
    throw new AppError({
      statusCode: 409,
      code: "PERIOD_OVERLAP",
      message: "טווח התאריכים חופף לתקופה קיימת",
      details: {
        overlapping_id: overlap.id,
        name: overlap.name,
        start_date: overlap.start_date,
        end_date: overlap.end_date,
      },
    });
  }
}

export async function createPeriod(payload, userId) {
  const normalized = validatePeriodPayload(payload);
  return await withTransaction(async (conn) => {
    await assertNoPeriodOverlap(normalized.start_date, normalized.end_date, null, conn);
    const id = await calendarRepo.insertPeriod(
      { ...normalized, updated_by: userId ?? null },
      conn,
    );
    return await calendarRepo.findPeriodById(id, conn);
  });
}

export async function updatePeriod(id, payload, userId) {
  const normalized = validatePeriodPayload(payload);
  return await withTransaction(async (conn) => {
    const existing = await calendarRepo.findPeriodById(id, conn);
    if (!existing) {
      throw new AppError({
        statusCode: 404,
        code: "PERIOD_NOT_FOUND",
        message: "תקופה לא נמצאה",
      });
    }
    await assertNoPeriodOverlap(normalized.start_date, normalized.end_date, id, conn);
    await calendarRepo.updatePeriod(
      id,
      { ...normalized, updated_by: userId ?? null },
      conn,
    );
    return await calendarRepo.findPeriodById(id, conn);
  });
}

export async function deletePeriod(id) {
  const affected = await calendarRepo.deletePeriodById(id);
  if (affected === 0) {
    throw new AppError({
      statusCode: 404,
      code: "PERIOD_NOT_FOUND",
      message: "תקופה לא נמצאה",
    });
  }
}

// ─── weekly activity patterns ─────────────────────────────────────────────

/**
 * מרכיב פר-סדר את התבנית האפקטיבית + היסטוריה + מקור, מתוך שורות ממוינות
 * `effective_from DESC` בכל קבוצת-סדר (ראה calendar.repository.findPatternsBySederIds).
 * "אפקטיבית" = השורה הראשונה (המאוחרת ביותר) שאינה עתידית; rows כבר ממוינות
 * מהחדש לישן ולכן ה-find הראשון שעומד בתנאי הוא המדויק. אין שורה כלל ← fallback
 * (א'-ה' מוסכם בצד הצרכן/resolver — לא נשמר ולא מחושב כאן).
 */
function buildSederPattern(seder, rows, today) {
  const sederRows = rows.filter((row) => row.seder_id === seder.id);
  const effective = sederRows.find((row) => row.effective_from <= today) ?? null;
  return {
    seder_id: seder.id,
    name: seder.name,
    effective,
    source: effective ? "pattern" : "fallback",
    history: sederRows,
  };
}

/**
 * סדרים מושבתים הם opt-in: דף הסדר נפתח גם לסדר מושבת (ולכן צריך את התבנית שלו),
 * אבל הלוח עצמו לא מציג אותו - ולכן ברירת המחדל נשארת active-only, כמו ב-getDays.
 */
export async function listPatterns({ includeInactive = false } = {}) {
  const today = todayInIsrael();
  const sedarim = includeInactive
    ? await sederService.listAllSedarimBasic()
    : await sederService.listActiveSedarimBasic();
  const rows = await calendarRepo.findPatternsBySederIds(
    sedarim.map((s) => s.id),
  );
  return sedarim.map((seder) => buildSederPattern(seder, rows, today));
}

/**
 * שורה שתאריך-התחולה שלה קודם להיום כבר עיצבה את ההכרעה של תאריכי-עבר, ולכן
 * היא קפואה - עריכתה או מחיקתה היא שינוי רטרואקטיבי בדלת האחורית. שורה של היום
 * או של העתיד ניתנת לשינוי (גבול inclusive).
 */
function assertPatternIsEditable(row, today) {
  if (row.effective_from < today) {
    throw new AppError({
      statusCode: 409,
      code: "PATTERN_ALREADY_EFFECTIVE",
      message: "לא ניתן לשנות או למחוק שורת ימי-פעילות שכבר נכנסה לתוקף",
      details: { effective_from: row.effective_from },
    });
  }
}

/**
 * תאריך-תחולה בעבר מותר רק כהגדרה ראשונה (אין לסדר אף שורה). שאילתת ה-count
 * רצה רק במסלול-העבר, כדי שהמסלול הראשי (היום/עתיד) לא ישלם query נוסף.
 */
async function assertPatternNotRetroactive(sederId, effectiveFrom, today) {
  if (effectiveFrom < today) {
    const existingCount = await calendarRepo.countPatternsBySeder(sederId);
    if (existingCount > 0) {
      throw new AppError({
        statusCode: 409,
        code: "PATTERN_RETRO_BLOCKED",
        message: "לא ניתן לשנות ימי פעילות בעבר. שינוי חל מכאן והלאה.",
        fields: { effective_from: "לא ניתן לקבוע תאריך תחולה בעבר" },
      });
    }
  }
}

export async function createPattern(payload, userId) {
  const normalized = validatePatternPayload(payload);
  const today = todayInIsrael();
  await sederService.getById(normalized.seder_id); // זורק SEDER_NOT_FOUND (404) אם לא קיים
  await assertPatternNotRetroactive(
    normalized.seder_id,
    normalized.effective_from,
    today,
  );

  const existing = await calendarRepo.findPatternByKey(
    normalized.seder_id,
    normalized.effective_from,
  );
  if (existing) {
    throw new AppError({
      statusCode: 409,
      code: "PATTERN_EXISTS",
      message: "כבר קיימת תבנית לסדר זה מתאריך זה",
      fields: { effective_from: "כבר קיימת תבנית לתאריך זה" },
    });
  }

  const id = await calendarRepo.insertPattern({ ...normalized, updated_by: userId ?? null });
  return await calendarRepo.findPatternById(id);
}

/**
 * עדכון שבעת הבוליאנים של שורת-תבנית שטרם נכנסה לתוקף (היום או עתידי).
 * אין בדיקת-קיום לסדר - קיום השורה מוכיח אותו דרך fk_pattern_seder.
 * כתיבה בודדת, ולכן בלי withTransaction.
 */
export async function updatePatternDays(id, payload, userId) {
  const days = validatePatternDaysPayload(payload);
  const today = todayInIsrael();

  const row = await calendarRepo.findPatternById(id);
  if (!row) {
    throw new AppError({
      statusCode: 404,
      code: "PATTERN_NOT_FOUND",
      message: "שורת תבנית לא נמצאה",
    });
  }
  assertPatternIsEditable(row, today);

  await calendarRepo.updatePatternDays(id, {
    ...days,
    updated_by: userId ?? null,
  });
  return await calendarRepo.findPatternById(id);
}

/** מחיקת שורת-תבנית - רק שורה שטרם נכנסה לתוקף ("ביטול שינוי מתוזמן"). */
export async function deletePattern(id) {
  const today = todayInIsrael();
  const row = await calendarRepo.findPatternById(id);
  if (!row) {
    throw new AppError({
      statusCode: 404,
      code: "PATTERN_NOT_FOUND",
      message: "שורת תבנית לא נמצאה",
    });
  }
  assertPatternIsEditable(row, today);
  await calendarRepo.deletePatternById(id);
}

// ─── days (resolved read model + edit) ─────────────────────────────────────

/**
 * מודל-הקריאה המרכזי: לכל תאריך בטווח [from, to] - מצב-יום, תקופה, ולכל סדר
 * פעיל האם פועל, באילו שעות, ומקור ההכרעה. אוסף נתונים גולמיים ומרכיב אותם
 * דרך calendar.resolver.js הטהור (resolveDays).
 */
export async function getDays(from, to) {
  const range = validateDaysRange({ from, to });
  const sedarim = await sederService.listActiveSedarimBasic();
  const sederIds = sedarim.map((s) => s.id);

  const [periods, dayOverrides, sederOverrides, patternRows] = await Promise.all([
    calendarRepo.findPeriodsInRange(range.from, range.to),
    calendarRepo.findDayOverridesInRange(range.from, range.to),
    calendarRepo.findSederOverridesInRange(range.from, range.to),
    calendarRepo.findPatternsBySederIds(sederIds),
  ]);

  const days = resolveDays({
    from: range.from,
    to: range.to,
    periods,
    patternRows,
    dayOverrides,
    sederOverrides,
    sedarim,
  });

  return { from: range.from, to: range.to, days };
}

/**
 * פותר את שעות ה-override לכל פריט מנורמל מול שעות-הבסיס של הסדר המתאים.
 * זורק SEDER_NOT_FOUND (D4) אם seder_id אינו בין הסדרים הפעילים.
 */
function resolveDaySedarim(normalizedSedarim, sedarimById) {
  return normalizedSedarim.map((item) => {
    const seder = sedarimById.get(item.seder_id);
    if (!seder) {
      throw new AppError({
        statusCode: 404,
        code: "SEDER_NOT_FOUND",
        message: "סדר לא נמצא",
        fields: { seder_id: "סדר לא נמצא או לא פעיל" },
      });
    }
    const hours = resolveOverrideHours({ baseStart: seder.start_time, baseEnd: seder.end_time, item });
    return { seder_id: item.seder_id, is_canceled: item.is_canceled, note: item.note, ...hours };
  });
}

/**
 * replace-מלא (delete-then-insert) של override-י היום: מצב-יום וכל override-י
 * הסדרים. הלקוח שולח את המצב השלם הרצוי - override שלא נשלח נמחק. קלט שעות
 * מוחלט או יחסי (ראו resolveOverrideHours) - נשמר תמיד מוחלט. מחזיר את היום
 * המחושב אחרי הכתיבה (200).
 */
export async function replaceDay(date, payload, userId) {
  const validDate = validateDateParam(date);
  const normalized = validateDayPayload(payload);

  const sedarim = await sederService.listActiveSedarimBasic();
  const sedarimById = new Map(sedarim.map((s) => [s.id, s]));
  const resolvedSedarim = resolveDaySedarim(normalized.sedarim, sedarimById);

  if (normalized.day_type === null && resolvedSedarim.length === 0) {
    throw new AppError({
      statusCode: 400,
      code: "DATE_HAS_NO_CHANGES",
      message: "לא נשלחו שינויים ליום זה - למחיקת כל החריגות יש להשתמש ב-DELETE",
    });
  }

  await withTransaction(async (conn) => {
    await calendarRepo.deleteDayOverrideByDate(validDate, conn);
    await calendarRepo.deleteSederOverridesByDate(validDate, conn);

    if (normalized.day_type !== null) {
      await calendarRepo.insertDayOverride(
        { date: validDate, day_type: normalized.day_type, reason: normalized.reason, updated_by: userId ?? null },
        conn,
      );
    }

    for (const item of resolvedSedarim) {
      await calendarRepo.insertSederOverride({ date: validDate, updated_by: userId ?? null, ...item }, conn);
    }
  });

  const { days } = await getDays(validDate, validDate);
  return days[0];
}

/** ניקוי כל ה-overrides של היום (חזרה לברירת המחדל). Idempotent - 204 גם אם לא היה מה למחוק. */
export async function clearDay(date) {
  const validDate = validateDateParam(date);
  await withTransaction(async (conn) => {
    await calendarRepo.deleteDayOverrideByDate(validDate, conn);
    await calendarRepo.deleteSederOverridesByDate(validDate, conn);
  });
}
