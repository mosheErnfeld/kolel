import { AppError } from "../utils/AppError.js";
import { normalizeTimeField, timeToSeconds, secondsToTime } from "../utils/time.js";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const PERIOD_TYPES = ["zman", "bein_hazmanim"];
const DAY_KEYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const DAYS_REQUIRED_MESSAGE = "שדה חובה - כל 7 ימי השבוע כ-true/false";
const DAY_TYPE_VALUES = ["learning", "no_learning"];
const MAX_DAYS_RANGE_DAYS = 366; // כמו GET /api/attendance/export - תקרת בטיחות

/** "YYYY-MM-DD" תחבירי + תאריך קלנדרי אמיתי (דוחה למשל 2026-02-30). */
function isValidIsoDate(value) {
  if (typeof value !== "string" || !DATE_RE.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

function throwValidationError(fields) {
  throw new AppError({
    statusCode: 400,
    code: "VALIDATION_ERROR",
    message: "ערכים לא תקינים",
    fields,
  });
}

/**
 * ולידציה טהורה לתקופה בשם (`calendar_periods`). מחזיר payload מנורמל
 * `{ name, period_type, start_date, end_date, note }` או זורק `AppError` עם `fields`.
 */
export function validatePeriodPayload(payload) {
  const fields = {};
  const { name, period_type, start_date, end_date, note } = payload ?? {};

  const trimmedName = typeof name === "string" ? name.trim() : "";
  if (!trimmedName) {
    fields.name = "שדה חובה";
  }

  if (!PERIOD_TYPES.includes(period_type)) {
    fields.period_type = 'חייב להיות "zman" או "bein_hazmanim"';
  }

  const startValid = isValidIsoDate(start_date);
  const endValid = isValidIsoDate(end_date);
  if (!startValid) {
    fields.start_date = "תאריך לא תקין (YYYY-MM-DD)";
  }
  if (!endValid) {
    fields.end_date = "תאריך לא תקין (YYYY-MM-DD)";
  }
  if (startValid && endValid && start_date > end_date) {
    fields.end_date = "תאריך הסיום חייב להיות אחרי תאריך ההתחלה או שווה לו";
  }

  if (Object.keys(fields).length > 0) {
    throwValidationError(fields);
  }

  const trimmedNote = typeof note === "string" ? note.trim() : "";
  return {
    name: trimmedName,
    period_type,
    start_date,
    end_date,
    note: trimmedNote || null,
  };
}

/**
 * בדיקת-צורה + נרמול ל-0/1 של שבעת בוליאני-השבוע. מחזירה null על קלט פסול
 * במקום לזרוק, כדי ששני הקוראים יוכלו להחליט בעצמם: validatePatternPayload
 * אוספת את השגיאה ל-fields יחד עם שאר השדות, ו-validatePatternDaysPayload זורקת מיד.
 */
function normalizePatternDays(days) {
  const isValid =
    typeof days === "object" &&
    days !== null &&
    !Array.isArray(days) &&
    DAY_KEYS.every((key) => typeof days[key] === "boolean");
  if (!isValid) return null;

  const normalized = {};
  for (const key of DAY_KEYS) {
    normalized[key] = days[key] ? 1 : 0;
  }
  return normalized;
}

/**
 * ולידציה טהורה לשורת תבנית שבועית פר-סדר (`seder_activity_patterns`). מחזיר payload
 * מנורמל `{ seder_id, effective_from, sun..sat }` (דגלים כ-0/1) או זורק `AppError` עם `fields`.
 */
export function validatePatternPayload(payload) {
  const fields = {};
  const { seder_id, effective_from, days } = payload ?? {};

  const sederId = Number(seder_id);
  if (!Number.isInteger(sederId) || sederId <= 0) {
    fields.seder_id = "שדה חובה, מספרי";
  }

  if (!isValidIsoDate(effective_from)) {
    fields.effective_from = "תאריך לא תקין (YYYY-MM-DD)";
  }

  const normalizedDays = normalizePatternDays(days);
  if (!normalizedDays) {
    fields.days = DAYS_REQUIRED_MESSAGE;
  }

  if (Object.keys(fields).length > 0) {
    throwValidationError(fields);
  }

  return {
    seder_id: sederId,
    effective_from,
    ...normalizedDays,
  };
}

/**
 * ולידציה ל-payload של PUT /patterns/:id. seder_id ו-effective_from הם זהות-השורה
 * ואינם ניתנים לשינוי - ולכן הם מתעלמים כאן בשקט ולא נדרשים.
 * מחזיר `{ sun..sat }` כ-0/1 או זורק AppError.
 */
export function validatePatternDaysPayload(payload) {
  const normalizedDays = normalizePatternDays(payload?.days);
  if (!normalizedDays) {
    throwValidationError({ days: DAYS_REQUIRED_MESSAGE });
  }
  return normalizedDays;
}

// ─── date param (PUT/DELETE /days/:date) ───────────────────────────────────

/** ולידציית פרמטר-הנתיב `:date`. מחזיר את התאריך התקין או זורק `AppError` עם `fields.date`. */
export function validateDateParam(date) {
  if (!isValidIsoDate(date)) {
    throw new AppError({
      statusCode: 400,
      code: "VALIDATION_ERROR",
      message: "פורמט תאריך לא תקין",
      fields: { date: 'חייב להיות "YYYY-MM-DD"' },
    });
  }
  return date;
}

// ─── days range (GET /days) ────────────────────────────────────────────────

/**
 * ולידציית טווח ל-`GET /days?from=&to=`. מחזיר `{ from, to }` או זורק `AppError`:
 * `MISSING_PARAMS` (חסר from/to), `INVALID_RANGE` (פורמט פסול או from>to),
 * `RANGE_TOO_LARGE` (מעל 366 יום, inclusive) - כמו `GET /api/attendance/export`.
 */
export function validateDaysRange({ from, to } = {}) {
  if (!from || !to) {
    throw new AppError({
      statusCode: 400,
      code: "MISSING_PARAMS",
      message: "חסרים פרמטרים: from, to הם שדות חובה",
    });
  }

  if (!isValidIsoDate(from) || !isValidIsoDate(to)) {
    throw new AppError({
      statusCode: 400,
      code: "INVALID_RANGE",
      message: "פורמט תאריך לא תקין (YYYY-MM-DD)",
    });
  }

  if (from > to) {
    throw new AppError({
      statusCode: 400,
      code: "INVALID_RANGE",
      message: "תאריך ההתחלה חייב להיות לפני תאריך הסיום",
    });
  }

  const rangeDays =
    Math.floor((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000) + 1;
  if (rangeDays > MAX_DAYS_RANGE_DAYS) {
    throw new AppError({
      statusCode: 400,
      code: "RANGE_TOO_LARGE",
      message: `הטווח המרבי הוא ${MAX_DAYS_RANGE_DAYS} ימים`,
    });
  }

  return { from, to };
}

// ─── day payload (PUT /days/:date) ─────────────────────────────────────────

/**
 * ולידציית-צורה טהורה לפריט סדר בודד בתוך `sedarim[]` של payload עריכת-יום.
 * לא בודקת קיום סדר ב-DB (D4 - תפקיד ה-service). כותבת שגיאות ל-`fields`
 * (מפתח `sedarim[<index>].<field>`) במקום לזרוק - כדי לאסוף את כל השגיאות
 * בפריטים לפני זריקה אחת ב-validateDayPayload.
 */
function validateDaySederItem(item, index, fields) {
  const prefix = `sedarim[${index}]`;
  const sederId = Number(item?.seder_id);
  if (!Number.isInteger(sederId) || sederId <= 0) {
    fields[`${prefix}.seder_id`] = "שדה חובה, מספרי";
    return null;
  }

  const isCanceled = item?.is_canceled === true;
  const trimmedNote = typeof item?.note === "string" ? item.note.trim() : "";
  const note = trimmedNote || null;

  if (isCanceled) {
    return { seder_id: sederId, is_canceled: true, hours: null, note };
  }

  const hasAbsolute = item?.start_time !== undefined && item?.end_time !== undefined;
  const hasRelative =
    item?.start_offset_minutes !== undefined && item?.end_offset_minutes !== undefined;

  if (hasAbsolute && hasRelative) {
    fields[`${prefix}.hours`] = "אסור לשלוח גם שעות מוחלטות וגם יחסיות לאותו סדר";
    return null;
  }

  if (hasAbsolute) {
    return {
      seder_id: sederId,
      is_canceled: false,
      hours: { mode: "absolute", start_time: item.start_time, end_time: item.end_time },
      note,
    };
  }

  if (hasRelative) {
    const startOffset = Number(item.start_offset_minutes);
    const endOffset = Number(item.end_offset_minutes);
    if (!Number.isInteger(startOffset) || !Number.isInteger(endOffset)) {
      fields[`${prefix}.hours`] = "היסט בדקות חייב להיות מספר שלם";
      return null;
    }
    return {
      seder_id: sederId,
      is_canceled: false,
      hours: { mode: "relative", start_offset_minutes: startOffset, end_offset_minutes: endOffset },
      note,
    };
  }

  fields[`${prefix}.hours`] = "יש לשלוח ביטול, שעות מוחלטות, או שעות יחסיות";
  return null;
}

/**
 * ולידציית-צורה טהורה ל-payload של `PUT /days/:date` (replace-מלא). לא בודקת
 * DB - לא קיום סדר (D4) ולא פתרון שעות מול הבסיס (ראה `resolveOverrideHours`).
 * מחזיר `{ day_type, reason, sedarim }` מנורמל, או זורק `AppError` עם `fields`.
 */
export function validateDayPayload(payload) {
  const fields = {};
  const { day_type, reason, sedarim } = payload ?? {};

  let normalizedDayType = null;
  if (day_type !== undefined && day_type !== null) {
    if (!DAY_TYPE_VALUES.includes(day_type)) {
      fields.day_type = 'חייב להיות "learning" או "no_learning"';
    } else {
      normalizedDayType = day_type;
    }
  }

  const trimmedReason = typeof reason === "string" ? reason.trim() : "";
  const normalizedReason = trimmedReason || null;
  // reason הוא מטא-דאטה של override-היום (D1 - מוצג רק כש-day_type_source="override");
  // בלי day_type אין override לצרף אליו - מונע no-op שקט שנראה כמו כתיבה (ראו D3).
  if (normalizedReason !== null && normalizedDayType === null) {
    fields.reason = "ניתן לשלוח reason רק בשילוב עם day_type";
  }

  const sedarimList = sedarim === undefined ? [] : sedarim;
  const normalizedSedarim = [];
  if (!Array.isArray(sedarimList)) {
    fields.sedarim = "חייב להיות מערך";
  } else {
    const seenSederIds = new Set();
    const duplicateSederIds = new Set();
    sedarimList.forEach((item, index) => {
      const normalized = validateDaySederItem(item, index, fields);
      if (!normalized) return;
      if (seenSederIds.has(normalized.seder_id)) {
        duplicateSederIds.add(normalized.seder_id);
      }
      seenSederIds.add(normalized.seder_id);
      normalizedSedarim.push(normalized);
    });
    // מונע שני overrides לאותו סדר באותה בקשה - בלי הבדיקה הזו הכפילות הייתה מתגלה
    // רק ב-DB (uq_seder_override_date) ומדווחת בטעות כ-DATE_OVERRIDE_CONFLICT
    // ("עודכן במקביל"), בעוד שזו בעיה בפיילוד הנוכחי ולא תחרות מול בקשה אחרת.
    if (duplicateSederIds.size > 0) {
      fields.sedarim = `seder_id כפול ברשימה: ${[...duplicateSederIds].join(", ")}`;
    }
  }

  if (Object.keys(fields).length > 0) {
    throwValidationError(fields);
  }

  return {
    day_type: normalizedDayType,
    reason: normalizedReason,
    sedarim: normalizedSedarim,
  };
}

// ─── override hours resolution (D2, D5) ────────────────────────────────────

/**
 * פותר override-שעות פר-סדר לשעות מוחלטות (D2): ביטול - אין שעות; מוחלט - נרמול
 * ב-`normalizeTime`; יחסי - היסט-דקות מעל שעות-הבסיס של הסדר. אוכף
 * `start_time < end_time` אחרי הפתרון - כולל סדר חוצה-חצות, שנחסם כאן בשגיאה
 * ברורה עד M10 (D5). טהור לחלוטין - אפס I/O.
 *
 * @param {object} params
 * @param {string} params.baseStart שעת-בסיס של הסדר ("HH:MM:SS", מ-`sedarim`)
 * @param {string} params.baseEnd שעת-בסיס של הסדר ("HH:MM:SS", מ-`sedarim`)
 * @param {{is_canceled:boolean, hours:{mode:"absolute"|"relative"}|null, seder_id:number}} params.item
 *   פריט מנורמל מ-`validateDayPayload`
 * @returns {{ start_time: string|null, end_time: string|null }}
 */
export function resolveOverrideHours({ baseStart, baseEnd, item }) {
  if (item.is_canceled) {
    return { start_time: null, end_time: null };
  }

  let startTime;
  let endTime;

  if (item.hours.mode === "absolute") {
    startTime = normalizeTimeField(item.hours.start_time, "start_time", "התחלה", {
      seder_id: item.seder_id,
    });
    endTime = normalizeTimeField(item.hours.end_time, "end_time", "סיום", {
      seder_id: item.seder_id,
    });
  } else {
    startTime = secondsToTime(timeToSeconds(baseStart) + item.hours.start_offset_minutes * 60);
    endTime = secondsToTime(timeToSeconds(baseEnd) + item.hours.end_offset_minutes * 60);
  }

  if (timeToSeconds(startTime) >= timeToSeconds(endTime)) {
    throw new AppError({
      statusCode: 400,
      code: "SEDER_OVERRIDE_TIME_INVALID",
      message: "שעת ההתחלה חייבת להיות לפני שעת הסיום (סדר חוצה-חצות אינו נתמך ב-override עד M10)",
      fields: { end_time: "חייבת להיות אחרי שעת ההתחלה" },
      details: { seder_id: item.seder_id },
    });
  }

  return { start_time: startTime, end_time: endTime };
}
