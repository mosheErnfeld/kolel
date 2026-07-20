import { test } from "node:test";
import assert from "node:assert/strict";
import {
  validatePeriodPayload,
  validatePatternPayload,
  validateDateParam,
  validateDaysRange,
  validateDayPayload,
  resolveOverrideHours,
} from "./calendar.validate.js";
import { AppError } from "../utils/AppError.js";

const validPeriod = {
  name: "  זמן אלול  ",
  period_type: "zman",
  start_date: "2026-08-01",
  end_date: "2026-09-30",
  note: "  ",
};

// ─── validatePeriodPayload ─────────────────────────────────────────────────

test("validatePeriodPayload: payload תקין - מנורמל (name trimmed, note ריק ← null)", () => {
  const result = validatePeriodPayload(validPeriod);
  assert.deepEqual(result, {
    name: "זמן אלול",
    period_type: "zman",
    start_date: "2026-08-01",
    end_date: "2026-09-30",
    note: null,
  });
});

test("validatePeriodPayload: start_date == end_date - מותר (תקופה של יום אחד)", () => {
  const result = validatePeriodPayload({ ...validPeriod, start_date: "2026-08-01", end_date: "2026-08-01" });
  assert.equal(result.start_date, result.end_date);
});

test("validatePeriodPayload: name חסר - VALIDATION_ERROR עם fields.name", () => {
  assert.throws(
    () => validatePeriodPayload({ ...validPeriod, name: "  " }),
    (err) => {
      assert.ok(err instanceof AppError);
      assert.equal(err.code, "VALIDATION_ERROR");
      assert.equal(err.statusCode, 400);
      assert.equal(err.fields.name, "שדה חובה");
      return true;
    },
  );
});

test("validatePeriodPayload: period_type לא בתחום ה-enum - fields.period_type", () => {
  assert.throws(
    () => validatePeriodPayload({ ...validPeriod, period_type: "summer" }),
    (err) => {
      assert.equal(err.fields.period_type, 'חייב להיות "zman" או "bein_hazmanim"');
      return true;
    },
  );
});

test("validatePeriodPayload: start_date בפורמט פסול - fields.start_date", () => {
  assert.throws(
    () => validatePeriodPayload({ ...validPeriod, start_date: "01-08-2026" }),
    (err) => {
      assert.equal(err.fields.start_date, "תאריך לא תקין (YYYY-MM-DD)");
      return true;
    },
  );
});

test("validatePeriodPayload: end_date תאריך קלנדרי לא קיים - fields.end_date", () => {
  assert.throws(
    () => validatePeriodPayload({ ...validPeriod, end_date: "2026-02-30" }),
    (err) => {
      assert.equal(err.fields.end_date, "תאריך לא תקין (YYYY-MM-DD)");
      return true;
    },
  );
});

test("validatePeriodPayload: start_date אחרי end_date - fields.end_date", () => {
  assert.throws(
    () => validatePeriodPayload({ ...validPeriod, start_date: "2026-09-30", end_date: "2026-08-01" }),
    (err) => {
      assert.equal(err.fields.end_date, "תאריך הסיום חייב להיות אחרי תאריך ההתחלה או שווה לו");
      return true;
    },
  );
});

// ─── validatePatternPayload ────────────────────────────────────────────────

const validPattern = {
  seder_id: 1,
  effective_from: "2026-09-01",
  days: { sun: true, mon: true, tue: true, wed: true, thu: true, fri: false, sat: false },
};

test("validatePatternPayload: payload תקין - דגלים מנורמלים ל-0/1", () => {
  const result = validatePatternPayload(validPattern);
  assert.deepEqual(result, {
    seder_id: 1,
    effective_from: "2026-09-01",
    sun: 1,
    mon: 1,
    tue: 1,
    wed: 1,
    thu: 1,
    fri: 0,
    sat: 0,
  });
});

test("validatePatternPayload: כל 7 הימים false - מותר (אין דרישה שיום אחד לפחות יהיה true)", () => {
  const result = validatePatternPayload({
    ...validPattern,
    days: { sun: false, mon: false, tue: false, wed: false, thu: false, fri: false, sat: false },
  });
  assert.equal(result.sun, 0);
  assert.equal(result.sat, 0);
});

test("validatePatternPayload: seder_id לא מספרי - fields.seder_id", () => {
  assert.throws(
    () => validatePatternPayload({ ...validPattern, seder_id: "abc" }),
    (err) => {
      assert.ok(err instanceof AppError);
      assert.equal(err.fields.seder_id, "שדה חובה, מספרי");
      return true;
    },
  );
});

test("validatePatternPayload: seder_id שלילי/אפס - fields.seder_id", () => {
  assert.throws(
    () => validatePatternPayload({ ...validPattern, seder_id: 0 }),
    (err) => {
      assert.equal(err.fields.seder_id, "שדה חובה, מספרי");
      return true;
    },
  );
});

test("validatePatternPayload: effective_from לא תקין - fields.effective_from", () => {
  assert.throws(
    () => validatePatternPayload({ ...validPattern, effective_from: "2026/09/01" }),
    (err) => {
      assert.equal(err.fields.effective_from, "תאריך לא תקין (YYYY-MM-DD)");
      return true;
    },
  );
});

test("validatePatternPayload: days חסר - fields.days", () => {
  assert.throws(
    () => validatePatternPayload({ seder_id: 1, effective_from: "2026-09-01" }),
    (err) => {
      assert.equal(err.fields.days, "שדה חובה - כל 7 ימי השבוע כ-true/false");
      return true;
    },
  );
});

test("validatePatternPayload: דגל לא-בוליאני (0/1 במקום true/false) - fields.days", () => {
  assert.throws(
    () => validatePatternPayload({ ...validPattern, days: { ...validPattern.days, sun: 1 } }),
    (err) => {
      assert.equal(err.fields.days, "שדה חובה - כל 7 ימי השבוע כ-true/false");
      return true;
    },
  );
});

test("validatePatternPayload: חסר יום אחד מתוך ה-7 - fields.days", () => {
  const { sat, ...missingSat } = validPattern.days;
  assert.throws(
    () => validatePatternPayload({ ...validPattern, days: missingSat }),
    (err) => {
      assert.equal(err.fields.days, "שדה חובה - כל 7 ימי השבוע כ-true/false");
      return true;
    },
  );
});

// ─── validateDateParam ──────────────────────────────────────────────────────

test("validateDateParam: תאריך תקין - מוחזר כפי שהוא", () => {
  assert.equal(validateDateParam("2026-09-13"), "2026-09-13");
});

test("validateDateParam: פורמט פסול - VALIDATION_ERROR עם fields.date", () => {
  assert.throws(
    () => validateDateParam("13-09-2026"),
    (err) => {
      assert.ok(err instanceof AppError);
      assert.equal(err.code, "VALIDATION_ERROR");
      assert.equal(err.fields.date, 'חייב להיות "YYYY-MM-DD"');
      return true;
    },
  );
});

test("validateDateParam: תאריך קלנדרי לא קיים - VALIDATION_ERROR", () => {
  assert.throws(
    () => validateDateParam("2026-02-30"),
    (err) => {
      assert.equal(err.code, "VALIDATION_ERROR");
      return true;
    },
  );
});

// ─── validateDaysRange ──────────────────────────────────────────────────────

test("validateDaysRange: טווח תקין - מוחזר כפי שהוא", () => {
  const result = validateDaysRange({ from: "2026-09-01", to: "2026-09-30" });
  assert.deepEqual(result, { from: "2026-09-01", to: "2026-09-30" });
});

test("validateDaysRange: from חסר - MISSING_PARAMS", () => {
  assert.throws(
    () => validateDaysRange({ to: "2026-09-30" }),
    (err) => {
      assert.ok(err instanceof AppError);
      assert.equal(err.code, "MISSING_PARAMS");
      assert.equal(err.statusCode, 400);
      return true;
    },
  );
});

test("validateDaysRange: to חסר - MISSING_PARAMS", () => {
  assert.throws(
    () => validateDaysRange({ from: "2026-09-01" }),
    (err) => {
      assert.equal(err.code, "MISSING_PARAMS");
      return true;
    },
  );
});

test("validateDaysRange: פורמט תאריך פסול - INVALID_RANGE", () => {
  assert.throws(
    () => validateDaysRange({ from: "01-09-2026", to: "2026-09-30" }),
    (err) => {
      assert.equal(err.code, "INVALID_RANGE");
      return true;
    },
  );
});

test("validateDaysRange: from אחרי to - INVALID_RANGE", () => {
  assert.throws(
    () => validateDaysRange({ from: "2026-09-30", to: "2026-09-01" }),
    (err) => {
      assert.equal(err.code, "INVALID_RANGE");
      return true;
    },
  );
});

test("validateDaysRange: טווח של בדיוק 366 יום - מותר", () => {
  const result = validateDaysRange({ from: "2026-01-01", to: "2027-01-01" });
  assert.deepEqual(result, { from: "2026-01-01", to: "2027-01-01" });
});

test("validateDaysRange: טווח של 367 יום - RANGE_TOO_LARGE", () => {
  assert.throws(
    () => validateDaysRange({ from: "2026-01-01", to: "2027-01-02" }),
    (err) => {
      assert.equal(err.code, "RANGE_TOO_LARGE");
      return true;
    },
  );
});

// ─── validateDayPayload ─────────────────────────────────────────────────────

test("validateDayPayload: payload ריק - מנורמל ל-day_type/reason null, sedarim ריק", () => {
  const result = validateDayPayload({});
  assert.deepEqual(result, { day_type: null, reason: null, sedarim: [] });
});

test("validateDayPayload: day_type תקין + reason מנוקה מרווחים", () => {
  const result = validateDayPayload({ day_type: "no_learning", reason: "  תענית  ", sedarim: [] });
  assert.equal(result.day_type, "no_learning");
  assert.equal(result.reason, "תענית");
});

test("validateDayPayload: reason ריק - מנורמל ל-null", () => {
  const result = validateDayPayload({ reason: "   " });
  assert.equal(result.reason, null);
});

test("validateDayPayload: day_type לא בתחום ה-enum - fields.day_type", () => {
  assert.throws(
    () => validateDayPayload({ day_type: "vacation" }),
    (err) => {
      assert.ok(err instanceof AppError);
      assert.equal(err.code, "VALIDATION_ERROR");
      assert.equal(err.fields.day_type, 'חייב להיות "learning" או "no_learning"');
      return true;
    },
  );
});

test("validateDayPayload: reason בלי day_type - fields.reason (מונע no-op שקט)", () => {
  assert.throws(
    () => validateDayPayload({ reason: "תענית" }),
    (err) => {
      assert.equal(err.fields.reason, "ניתן לשלוח reason רק בשילוב עם day_type");
      return true;
    },
  );
});

test("validateDayPayload: sedarim לא מערך - fields.sedarim", () => {
  assert.throws(
    () => validateDayPayload({ sedarim: "לא מערך" }),
    (err) => {
      assert.equal(err.fields.sedarim, "חייב להיות מערך");
      return true;
    },
  );
});

test("validateDayPayload: פריט is_canceled - hours null, note מנוקה", () => {
  const result = validateDayPayload({ sedarim: [{ seder_id: 1, is_canceled: true, note: "  תענית  " }] });
  assert.deepEqual(result.sedarim, [{ seder_id: 1, is_canceled: true, hours: null, note: "תענית" }]);
});

test("validateDayPayload: פריט עם שעות מוחלטות - hours.mode=absolute", () => {
  const result = validateDayPayload({
    sedarim: [{ seder_id: 1, start_time: "09:40", end_time: "13:00" }],
  });
  assert.deepEqual(result.sedarim, [
    { seder_id: 1, is_canceled: false, hours: { mode: "absolute", start_time: "09:40", end_time: "13:00" }, note: null },
  ]);
});

test("validateDayPayload: פריט עם שעות יחסיות - hours.mode=relative", () => {
  const result = validateDayPayload({
    sedarim: [{ seder_id: 1, start_offset_minutes: 10, end_offset_minutes: -5 }],
  });
  assert.deepEqual(result.sedarim, [
    {
      seder_id: 1,
      is_canceled: false,
      hours: { mode: "relative", start_offset_minutes: 10, end_offset_minutes: -5 },
      note: null,
    },
  ]);
});

test("validateDayPayload: פריט בלי seder_id - fields עם אינדקס", () => {
  assert.throws(
    () => validateDayPayload({ sedarim: [{ start_time: "09:00", end_time: "10:00" }] }),
    (err) => {
      assert.equal(err.fields["sedarim[0].seder_id"], "שדה חובה, מספרי");
      return true;
    },
  );
});

test("validateDayPayload: פריט מערבב מוחלט ויחסי - fields.hours עם אינדקס", () => {
  assert.throws(
    () =>
      validateDayPayload({
        sedarim: [{ seder_id: 1, start_time: "09:00", end_time: "10:00", start_offset_minutes: 5, end_offset_minutes: 10 }],
      }),
    (err) => {
      assert.equal(err.fields["sedarim[0].hours"], "אסור לשלוח גם שעות מוחלטות וגם יחסיות לאותו סדר");
      return true;
    },
  );
});

test("validateDayPayload: פריט לא-מבוטל בלי שעות בכלל - fields.hours", () => {
  assert.throws(
    () => validateDayPayload({ sedarim: [{ seder_id: 1 }] }),
    (err) => {
      assert.equal(err.fields["sedarim[0].hours"], "יש לשלוח ביטול, שעות מוחלטות, או שעות יחסיות");
      return true;
    },
  );
});

test("validateDayPayload: כמה פריטים פסולים - כל השגיאות נאספות ב-fields אחד", () => {
  assert.throws(
    () =>
      validateDayPayload({
        sedarim: [{ seder_id: 1 }, { seder_id: "abc", start_time: "09:00", end_time: "10:00" }],
      }),
    (err) => {
      assert.equal(err.fields["sedarim[0].hours"], "יש לשלוח ביטול, שעות מוחלטות, או שעות יחסיות");
      assert.equal(err.fields["sedarim[1].seder_id"], "שדה חובה, מספרי");
      return true;
    },
  );
});

test("validateDayPayload: seder_id כפול בין שני פריטים - fields.sedarim (לא DB, לא DATE_OVERRIDE_CONFLICT)", () => {
  assert.throws(
    () =>
      validateDayPayload({
        sedarim: [
          { seder_id: 1, is_canceled: true },
          { seder_id: 1, start_time: "09:00", end_time: "10:00" },
        ],
      }),
    (err) => {
      assert.ok(err instanceof AppError);
      assert.equal(err.code, "VALIDATION_ERROR");
      assert.equal(err.fields.sedarim, "seder_id כפול ברשימה: 1");
      return true;
    },
  );
});

test("validateDayPayload: seder_id כפול משולב עם פריט תקין אחר - שני הממצאים ב-fields", () => {
  assert.throws(
    () =>
      validateDayPayload({
        sedarim: [
          { seder_id: 1, is_canceled: true },
          { seder_id: 1, is_canceled: true },
          { seder_id: 2, is_canceled: true },
        ],
      }),
    (err) => {
      assert.equal(err.fields.sedarim, "seder_id כפול ברשימה: 1");
      return true;
    },
  );
});

// ─── resolveOverrideHours ───────────────────────────────────────────────────

const BASE_HOURS = { baseStart: "07:00:00", baseEnd: "12:00:00" };

test("resolveOverrideHours: is_canceled - שעות null", () => {
  const result = resolveOverrideHours({ ...BASE_HOURS, item: { seder_id: 1, is_canceled: true, hours: null } });
  assert.deepEqual(result, { start_time: null, end_time: null });
});

test("resolveOverrideHours: מוחלט - מנורמל ל-HH:MM:SS", () => {
  const result = resolveOverrideHours({
    ...BASE_HOURS,
    item: { seder_id: 1, is_canceled: false, hours: { mode: "absolute", start_time: "9:40", end_time: "13:00" } },
  });
  assert.deepEqual(result, { start_time: "09:40:00", end_time: "13:00:00" });
});

test("resolveOverrideHours: מוחלט - start>=end אחרי נרמול - SEDER_OVERRIDE_TIME_INVALID", () => {
  assert.throws(
    () =>
      resolveOverrideHours({
        ...BASE_HOURS,
        item: { seder_id: 1, is_canceled: false, hours: { mode: "absolute", start_time: "13:00", end_time: "13:00" } },
      }),
    (err) => {
      assert.ok(err instanceof AppError);
      assert.equal(err.code, "SEDER_OVERRIDE_TIME_INVALID");
      assert.equal(err.statusCode, 400);
      assert.equal(err.details.seder_id, 1);
      return true;
    },
  );
});

test("resolveOverrideHours: מוחלט - פורמט פסול - VALIDATION_ERROR עם fields.start_time", () => {
  assert.throws(
    () =>
      resolveOverrideHours({
        ...BASE_HOURS,
        item: { seder_id: 1, is_canceled: false, hours: { mode: "absolute", start_time: "abc", end_time: "13:00" } },
      }),
    (err) => {
      assert.equal(err.code, "VALIDATION_ERROR");
      assert.equal(err.fields.start_time, "פורמט שעה לא תקין");
      return true;
    },
  );
});

test("resolveOverrideHours: יחסי - היסט-דקות מעל שעות-הבסיס", () => {
  const result = resolveOverrideHours({
    ...BASE_HOURS,
    item: { seder_id: 1, is_canceled: false, hours: { mode: "relative", start_offset_minutes: -30, end_offset_minutes: 15 } },
  });
  assert.deepEqual(result, { start_time: "06:30:00", end_time: "12:15:00" });
});

test("resolveOverrideHours: יחסי - היסט שגורם ל-start>=end - SEDER_OVERRIDE_TIME_INVALID", () => {
  assert.throws(
    () =>
      resolveOverrideHours({
        ...BASE_HOURS,
        item: { seder_id: 1, is_canceled: false, hours: { mode: "relative", start_offset_minutes: 300, end_offset_minutes: 0 } },
      }),
    (err) => {
      assert.equal(err.code, "SEDER_OVERRIDE_TIME_INVALID");
      return true;
    },
  );
});
