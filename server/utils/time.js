import { AppError } from "./AppError.js";

const TIME_RE = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/;

/**
 * מנרמל מחרוזת זמן ל-`HH:MM:SS`. מקבל `HH:MM` או `HH:MM:SS`.
 * זורק AppError 400 אם הפורמט פסול או הערכים מחוץ לטווח.
 */
export function normalizeTime(value) {
  if (typeof value !== "string") {
    throw new AppError({
      statusCode: 400,
      code: "VALIDATION_ERROR",
      message: "פורמט זמן לא תקין",
    });
  }
  const m = value.trim().match(TIME_RE);
  if (!m) {
    throw new AppError({
      statusCode: 400,
      code: "VALIDATION_ERROR",
      message: "פורמט זמן לא תקין",
    });
  }
  const h = Number(m[1]);
  const mm = Number(m[2]);
  const ss = m[3] != null ? Number(m[3]) : 0;
  if (h < 0 || h > 23 || mm < 0 || mm > 59 || ss < 0 || ss > 59) {
    throw new AppError({
      statusCode: 400,
      code: "VALIDATION_ERROR",
      message: "פורמט זמן לא תקין",
    });
  }
  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(h)}:${pad(mm)}:${pad(ss)}`;
}

/**
 * נרמול זמן לשדה ספציפי (`start_time`/`end_time` וכדומה): עוטף את `normalizeTime`
 * ומתרגם כשל-פורמט לשגיאה עם `message`/`fields` ממוקדי-שדה (במקום ההודעה הגנרית
 * של `normalizeTime`). משמש דומיינים שצריכים להבדיל "שעת התחלה לא תקינה" מ-"שעת
 * סיום לא תקינה" בממשק (`seder.service.js`, `calendar.validate.js`).
 *
 * @param {string} value הערך הגולמי מהקלט
 * @param {string} field שם השדה להצגה ב-`fields` (למשל "start_time")
 * @param {string} label תיאור עברי לשילוב בהודעה (למשל "התחלה" / "סיום")
 * @param {object} [details] מידע נוסף אופציונלי ל-`details` של השגיאה
 * @returns {string} "HH:MM:SS" מנורמל
 */
export function normalizeTimeField(value, field, label, details) {
  try {
    return normalizeTime(value);
  } catch {
    throw new AppError({
      statusCode: 400,
      code: "VALIDATION_ERROR",
      message: `שעת ${label} לא תקינה`,
      fields: { [field]: "פורמט שעה לא תקין" },
      ...(details ? { details } : {}),
    });
  }
}

/** ממיר מחרוזת "HH:MM" או "HH:MM:SS" לשניות מאז חצות */
export function timeToSeconds(timeStr) {
  const [h, m, s] = timeStr.split(":").map(Number);
  return h * 3600 + m * 60 + (Number.isFinite(s) ? s : 0);
}

/**
 * הופכי ל-timeToSeconds: ממיר שניות-מאז-חצות למחרוזת "HH:MM:SS". מעגן לטווח
 * יום (0-86399) כדי לתמוך בהיסט שחוצה חצות (למשל שעת-בסיס + offset שלילי/גדול).
 */
export function secondsToTime(totalSeconds) {
  const s = ((totalSeconds % 86400) + 86400) % 86400;
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(h)}:${pad(m)}:${pad(sec)}`;
}

/**
 * שניות מאז חצות מתוך DATETIME (string "YYYY-MM-DD HH:MM:SS" עם dateStrings ב-mysql2).
 * חיתוך טקסטואלי בלבד — אפס תלות ב-TZ של ה-OS.
 */
export function eventTimeToSeconds(eventTime) {
  if (typeof eventTime !== "string" || eventTime.length < 19) {
    throw new Error(`eventTimeToSeconds: expected DATETIME string, got ${typeof eventTime}`);
  }
  const h = Number(eventTime.slice(11, 13));
  const m = Number(eventTime.slice(14, 16));
  const s = Number(eventTime.slice(17, 19));
  return h * 3600 + m * 60 + s;
}

/**
 * הפרש בדקות בין שני זמנים. מקבל מחרוזת DATETIME ("YYYY-MM-DD HH:MM:SS") או Date.
 * עבור מחרוזת — מחליף רווח ב-T להפיכה ל-ISO ללא TZ (פרסור local אחיד בכל פלטפורמה);
 * שני הצדדים מפורשים באותו TZ → ההפרש לא תלוי ב-process TZ.
 */
export function diffMinutes(a, b) {
  const toDate = (v) => {
    if (v instanceof Date) return v;
    if (typeof v === "string" && v.includes(" ")) {
      return new Date(v.replace(" ", "T"));
    }
    return new Date(v);
  };
  return (toDate(b) - toDate(a)) / 60_000;
}

const WALL_CLOCK_INPUT_RE =
  /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?$/;

/**
 * מנרמל קלט שעון-קיר ישראל (T-form או עם רווח) ל-"YYYY-MM-DD HH:MM:00".
 * ללא new Date() - אין תלות ב-TZ של השרת או הלקוח על הקלט המוקלד.
 */
export function normalizeWallClockInput(value, { field = "datetime" } = {}) {
  if (value === null || value === undefined) {
    throw new AppError({
      statusCode: 400,
      code: "VALIDATION_ERROR",
      message: "ערכים לא תקינים",
      fields: { [field]: "תאריך לא תקין" },
    });
  }
  if (typeof value !== "string") {
    throw new AppError({
      statusCode: 400,
      code: "VALIDATION_ERROR",
      message: "ערכים לא תקינים",
      fields: { [field]: "תאריך לא תקין" },
    });
  }
  const m = value.trim().match(WALL_CLOCK_INPUT_RE);
  if (!m) {
    throw new AppError({
      statusCode: 400,
      code: "VALIDATION_ERROR",
      message: "ערכים לא תקינים",
      fields: { [field]: "תאריך לא תקין" },
    });
  }
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const h = Number(m[4]);
  const mi = Number(m[5]);
  if (
    mo < 1 ||
    mo > 12 ||
    d < 1 ||
    d > 31 ||
    h < 0 ||
    h > 23 ||
    mi < 0 ||
    mi > 59
  ) {
    throw new AppError({
      statusCode: 400,
      code: "VALIDATION_ERROR",
      message: "ערכים לא תקינים",
      fields: { [field]: "תאריך לא תקין" },
    });
  }
  const pad = (n) => String(n).padStart(2, "0");
  return `${m[1]}-${m[2]}-${m[3]} ${pad(h)}:${pad(mi)}:00`;
}

/** דקת ישראל מ-DATETIME: "YYYY-MM-DD HH:MM" (להשוואות מחרוזת). */
export function israelDatetimeToMinute(israelDatetime) {
  if (typeof israelDatetime !== "string" || israelDatetime.length < 16) {
    return israelDatetime ?? "";
  }
  return israelDatetime.slice(0, 16);
}

/** "YYYY-MM-DD" של היום בשעון ישראל. עמיד ל-DST. */
export function todayInIsrael() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jerusalem",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const get = (t) => parts.find((p) => p.type === t)?.value ?? "00";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/**
 * ממיר ערך זמן (ISO string / Date) למחרוזת DATETIME בשעון ישראל — `"YYYY-MM-DD HH:MM:SS"`.
 * משמש לבניית ערכי DATETIME לפני שמירה ב-MySQL (לפי כלל time-handling: לעולם לא שולחים Date object).
 */
export function toIsraelDatetime(value) {
  const d = value instanceof Date ? value : new Date(value);
  if (isNaN(d.getTime())) return null;
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jerusalem",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(d);
  const get = (t) => parts.find((p) => p.type === t)?.value ?? "00";
  const h = get("hour") === "24" ? "00" : get("hour");
  return `${get("year")}-${get("month")}-${get("day")} ${h}:${get("minute")}:${get("second")}`;
}

/**
 * מחזיר את תאריך החמישי של שבוע הלוח (א'-ש') של dateStr.
 *
 * השימוש: עיגון של דיווחי בונוסים שבועיים (frequency='weekly') ליום אחד קבוע
 * בכל שבוע לוח, כדי שכל דיווח (מכל יום ומכל view) ייפול ב-period עקבי.
 *
 * הלוגיקה: daysToThursday = 4 - dow (0=א', 4=ה', 5=ו', 6=ש').
 *  - א'-ה' → חמישי קדימה באותו שבוע לוח (0..4 ימים).
 *  - שישי/שבת → חמישי אחורה באותו שבוע לוח (-1/-2 ימים),
 *    כלומר שייכים לשבוע העבודה ה**קודם** (לפי הגדרת הקולל: שבוע עבודה = א'-ה').
 *
 * דוגמאות (שבוע 10-16/5/2026):
 *  - א' 10/5 → 14/5
 *  - ה' 14/5 → 14/5
 *  - ו' 15/5 → 14/5
 *  - ש' 16/5 → 14/5
 *  - א' 17/5 → 21/5 (שבוע הבא)
 *
 * @param {string} dateStr "YYYY-MM-DD"
 * @returns {string} "YYYY-MM-DD" של החמישי
 */
export function normalizeToWeekThursday(dateStr) {
  if (typeof dateStr !== "string" || dateStr.length < 10) {
    throw new AppError({
      statusCode: 400,
      code: "VALIDATION_ERROR",
      message: "פורמט תאריך לא תקין",
      fields: { date: 'חייב להיות "YYYY-MM-DD"' },
    });
  }
  const d = new Date(`${dateStr.slice(0, 10)}T00:00:00Z`);
  if (isNaN(d.getTime())) {
    throw new AppError({
      statusCode: 400,
      code: "VALIDATION_ERROR",
      message: "פורמט תאריך לא תקין",
      fields: { date: 'חייב להיות "YYYY-MM-DD"' },
    });
  }
  const dow = d.getUTCDay(); // 0=Sun, ..., 4=Thu, 5=Fri, 6=Sat
  const daysToThursday = 4 - dow;
  d.setUTCDate(d.getUTCDate() + daysToThursday);
  return d.toISOString().slice(0, 10);
}

/**
 * snap של תאריך ל-`effective_from` קנוני של reminder stream לפי frequency:
 *  - `monthly` / `ones` / undefined / null → היום הראשון של אותו חודש (`YYYY-MM-01`).
 *  - `weekly` → תאריך של יום ראשון של אותו שבוע לוח (א'-ש').
 *
 * אותה לוגיקה כמו ה-`DAYOFWEEK(d) - 1` SQL במיגרציית 6.1 — אך ב-application
 * layer, ב-UTC טהור, בלי תלות ב-process TZ או ב-MySQL `time_zone`. השימוש בכל
 * הקוד עובר דרך helper אחד זה (אין snap מקומי).
 *
 * @param {string} dateStr "YYYY-MM-DD"
 * @param {'weekly'|'monthly'|'ones'|null|undefined} frequency
 * @returns {string} "YYYY-MM-DD"
 */
export function snapEffectiveFrom(dateStr, frequency) {
  if (typeof dateStr !== "string" || dateStr.length < 10) {
    throw new AppError({
      statusCode: 400,
      code: "VALIDATION_ERROR",
      message: "פורמט תאריך לא תקין",
      fields: { effective_from: 'חייב להיות "YYYY-MM-DD"' },
    });
  }
  const head = dateStr.slice(0, 10);
  const d = new Date(`${head}T00:00:00Z`);
  if (isNaN(d.getTime())) {
    throw new AppError({
      statusCode: 400,
      code: "VALIDATION_ERROR",
      message: "פורמט תאריך לא תקין",
      fields: { effective_from: 'חייב להיות "YYYY-MM-DD"' },
    });
  }

  if (frequency === "weekly") {
    const dow = d.getUTCDay(); // 0=Sun ... 6=Sat
    d.setUTCDate(d.getUTCDate() - dow);
    return d.toISOString().slice(0, 10);
  }

  return `${head.slice(0, 7)}-01`;
}

/**
 * הוספת/חיסור ימים לתאריך בפורמט "YYYY-MM-DD" — חשבון UTC טהור, ללא תלות ב-process TZ.
 * שימוש: חישוב earliest_allowed (last_valid_to + 1) להפעלה מחדש של אברך, וכל מקרה
 * שצריך הסטה של ימים מבלי להישבר על מעבר חודש/שנה/DST.
 *
 * @param {string} dateStr "YYYY-MM-DD"
 * @param {number} n מספר ימים להוסיף (יכול להיות שלילי)
 * @returns {string} "YYYY-MM-DD"
 */
export function addDaysIso(dateStr, n) {
  if (typeof dateStr !== "string" || dateStr.length < 10) {
    throw new AppError({
      statusCode: 400,
      code: "VALIDATION_ERROR",
      message: "פורמט תאריך לא תקין",
      fields: { date: 'חייב להיות "YYYY-MM-DD"' },
    });
  }
  const d = new Date(`${dateStr.slice(0, 10)}T00:00:00Z`);
  if (isNaN(d.getTime())) {
    throw new AppError({
      statusCode: 400,
      code: "VALIDATION_ERROR",
      message: "פורמט תאריך לא תקין",
      fields: { date: 'חייב להיות "YYYY-MM-DD"' },
    });
  }
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/**
 * מפרמט לזמן תצוגה "HH:MM:SS". מקבל DATETIME string ("YYYY-MM-DD HH:MM:SS" / T-form)
 * או TIME string ("HH:MM" / "HH:MM:SS"). מחזיר "" לקלט ריק/פסול.
 * חיתוך טקסטואלי בלבד — ללא new Date, אפס תלות ב-TZ.
 */
export function formatHMS(value) {
  if (typeof value !== "string" || !value) return "";
  if (value.length >= 19 && (value[10] === " " || value[10] === "T")) {
    return value.slice(11, 19);
  }
  const m = value.trim().match(TIME_RE);
  if (!m) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(Number(m[1]))}:${m[2]}:${m[3] ?? "00"}`;
}

/**
 * מפרמט משך בשניות ל-"h:mm:ss" (שעות ללא padding, דקות/שניות עם padding).
 * `—` ל-null/undefined. תואם ל-`formatDuration` בלקוח.
 */
export function formatDuration(seconds) {
  if (seconds == null) return "—";
  const sign = seconds < 0 ? "-" : "";
  const abs = Math.abs(seconds);
  const h = Math.floor(abs / 3600);
  const m = Math.floor((abs % 3600) / 60);
  const s = abs % 60;
  return `${sign}${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

/** שניות מאז חצות בשעון ישראל, נכון לעכשיו. עמיד ל-DST. */
export function currentSecondsInIsrael() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jerusalem",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(new Date());
  const get = (t) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  // en-GB עם hour12:false עלול להחזיר '24' בחצות; נורמליזציה.
  const h = get("hour") % 24;
  return h * 3600 + get("minute") * 60 + get("second");
}
