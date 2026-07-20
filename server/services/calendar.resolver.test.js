import { test } from "node:test";
import assert from "node:assert/strict";
import { resolveDays } from "./calendar.resolver.js";

// שבוע ידוע: 2026-01-04=א' ... 2026-01-08=ה' ; 2026-01-02=ו' (שישי), 2026-01-03=ש' (שבת).
// (מאומת: 2026-01-01 = יום ה'.)

const ZMAN_WINTER = { id: 1, name: "זמן חורף", period_type: "zman", start_date: "2026-01-01", end_date: "2026-03-01" };
const BEIN_HAZMANIM = { id: 2, name: "בין הזמנים ניסן", period_type: "bein_hazmanim", start_date: "2026-01-01", end_date: "2026-03-01" };

const SEDER_1 = { id: 1, name: "בוקר", start_time: "07:00:00", end_time: "12:00:00" };
const SEDER_2 = { id: 2, name: "ערב", start_time: "19:00:00", end_time: "21:00:00" };

const PATTERN_SUN_THU = { seder_id: 1, effective_from: "2026-01-01", sun: 1, mon: 1, tue: 1, wed: 1, thu: 1, fri: 0, sat: 0 };

function resolveOneDay(date, overrides = {}) {
  const days = resolveDays({
    from: date,
    to: date,
    periods: [],
    patternRows: [],
    dayOverrides: [],
    sederOverrides: [],
    sedarim: [],
    ...overrides,
  });
  assert.equal(days.length, 1);
  return days[0];
}

// ─── מצב-יום בסיסי ──────────────────────────────────────────────────────────

test("resolveDays: יום ללא תקופה וללא override - undefined, period null, sedarim ריק", () => {
  const day = resolveOneDay("2026-01-04", { sedarim: [SEDER_1], patternRows: [PATTERN_SUN_THU] });
  assert.deepEqual(day, {
    date: "2026-01-04",
    period: null,
    day_type: "undefined",
    day_type_source: "default",
    reason: null,
    sedarim: [],
  });
});

test("resolveDays: תקופת zman - learning; סדר בתבנית פועל בשעות הבסיס (source=pattern)", () => {
  const day = resolveOneDay("2026-01-04", {
    periods: [ZMAN_WINTER],
    patternRows: [PATTERN_SUN_THU],
    sedarim: [SEDER_1],
  });
  assert.equal(day.day_type, "learning");
  assert.equal(day.day_type_source, "default");
  assert.deepEqual(day.period, { id: 1, name: "זמן חורף", period_type: "zman" });
  assert.deepEqual(day.sedarim, [
    { seder_id: 1, operates: true, start_time: "07:00:00", end_time: "12:00:00", source: "pattern", note: null },
  ]);
});

test("resolveDays: תקופת bein_hazmanim - no_learning; sedarim ריק גם אם הסדר בתבנית", () => {
  const day = resolveOneDay("2026-01-04", {
    periods: [BEIN_HAZMANIM],
    patternRows: [PATTERN_SUN_THU],
    sedarim: [SEDER_1],
  });
  assert.equal(day.day_type, "no_learning");
  assert.deepEqual(day.sedarim, []);
});

// ─── fallback ו-D6 (סדר לא-נכלל) ────────────────────────────────────────────

test("resolveDays: fallback - סדר בלי אף שורת תבנית פועל א'-ה' בשעות הבסיס", () => {
  const day = resolveOneDay("2026-01-04", {
    periods: [ZMAN_WINTER],
    patternRows: [],
    sedarim: [SEDER_2],
  });
  assert.deepEqual(day.sedarim, [
    { seder_id: 2, operates: true, start_time: "19:00:00", end_time: "21:00:00", source: "fallback", note: null },
  ]);
});

test("resolveDays: סדר לא בתבנית, לא ב-fallback (יום שישי), אין override - לא נכלל ב-sedarim (D6)", () => {
  const day = resolveOneDay("2026-01-02", {
    periods: [ZMAN_WINTER],
    patternRows: [],
    sedarim: [SEDER_2],
  });
  assert.deepEqual(day.sedarim, []);
});

// ─── off_pattern ────────────────────────────────────────────────────────────

test("resolveDays: off_pattern - override עם שעות ביום שמחוץ לתבנית האפקטיבית", () => {
  const day = resolveOneDay("2026-01-02", {
    periods: [ZMAN_WINTER],
    patternRows: [PATTERN_SUN_THU], // שישי (fri=0) לא בתבנית
    sederOverrides: [{ date: "2026-01-02", seder_id: 1, is_canceled: 0, start_time: "10:00:00", end_time: "11:00:00", note: "מיוחד" }],
    sedarim: [SEDER_1],
  });
  assert.deepEqual(day.sedarim, [
    { seder_id: 1, operates: true, start_time: "10:00:00", end_time: "11:00:00", source: "off_pattern", note: "מיוחד" },
  ]);
});

// ─── canceled ───────────────────────────────────────────────────────────────

test("resolveDays: canceled - override מבטל את הסדר גם ביום שהוא בתבנית", () => {
  const day = resolveOneDay("2026-01-04", {
    periods: [ZMAN_WINTER],
    patternRows: [PATTERN_SUN_THU],
    sederOverrides: [{ date: "2026-01-04", seder_id: 1, is_canceled: 1, start_time: null, end_time: null, note: "תענית" }],
    sedarim: [SEDER_1],
  });
  assert.deepEqual(day.sedarim, [{ seder_id: 1, operates: false, source: "canceled", note: "תענית" }]);
});

// ─── היררכיה: override-יום גובר על day_type בלבד, לא על התקופה ─────────────

test("resolveDays: יום לימוד בתוך בין-הזמנים - period נשאר בין-הזמנים, day_type=learning מה-override, סדרים מחושבים כרגיל", () => {
  const day = resolveOneDay("2026-01-04", {
    periods: [BEIN_HAZMANIM],
    dayOverrides: [{ date: "2026-01-04", day_type: "learning", reason: null }],
    patternRows: [PATTERN_SUN_THU],
    sedarim: [SEDER_1],
  });
  assert.deepEqual(day.period, { id: 2, name: "בין הזמנים ניסן", period_type: "bein_hazmanim" });
  assert.equal(day.day_type, "learning");
  assert.equal(day.day_type_source, "override");
  assert.deepEqual(day.sedarim, [
    { seder_id: 1, operates: true, start_time: "07:00:00", end_time: "12:00:00", source: "pattern", note: null },
  ]);
});

test("resolveDays: אין-לימודים בתוך זמן - period נשאר זמן, day_type=no_learning, sedarim ריק, reason עובר (passthrough)", () => {
  const day = resolveOneDay("2026-01-04", {
    periods: [ZMAN_WINTER],
    dayOverrides: [{ date: "2026-01-04", day_type: "no_learning", reason: "יום גיבוש" }],
    patternRows: [PATTERN_SUN_THU],
    sedarim: [SEDER_1],
  });
  assert.deepEqual(day.period, { id: 1, name: "זמן חורף", period_type: "zman" });
  assert.equal(day.day_type, "no_learning");
  assert.equal(day.day_type_source, "override");
  assert.equal(day.reason, "יום גיבוש");
  assert.deepEqual(day.sedarim, []);
});

// ─── ריבוי effective_from - בחירת השורה ההיסטורית הנכונה ──────────────────

test("resolveDays: ריבוי effective_from - תאריך לפני ה-effective_from החדש משתמש בשורה הישנה", () => {
  const patternRows = [
    { seder_id: 1, effective_from: "2026-06-01", sun: 0, mon: 1, tue: 1, wed: 1, thu: 1, fri: 1, sat: 0 },
    { seder_id: 1, effective_from: "2026-01-01", sun: 1, mon: 1, tue: 1, wed: 1, thu: 1, fri: 0, sat: 0 },
  ];
  const day = resolveOneDay("2026-01-04", { // א', לפני 2026-06-01 - צריך את השורה הישנה (sun=1)
    periods: [ZMAN_WINTER],
    patternRows,
    sedarim: [SEDER_1],
  });
  assert.deepEqual(day.sedarim, [
    { seder_id: 1, operates: true, start_time: "07:00:00", end_time: "12:00:00", source: "pattern", note: null },
  ]);
});

test("resolveDays: ריבוי effective_from - תאריך אחרי ה-effective_from החדש משתמש בשורה החדשה (וממנה נעדר א')", () => {
  const patternRows = [
    { seder_id: 1, effective_from: "2026-06-01", sun: 0, mon: 1, tue: 1, wed: 1, thu: 1, fri: 1, sat: 0 },
    { seder_id: 1, effective_from: "2026-01-01", sun: 1, mon: 1, tue: 1, wed: 1, thu: 1, fri: 0, sat: 0 },
  ];
  const zmanAllYear = { ...ZMAN_WINTER, end_date: "2026-12-31" };
  const day = resolveOneDay("2026-08-02", { // א', אחרי 2026-06-01 - השורה החדשה: sun=0 -> לא בתבנית, אין fallback (יש שורה אפקטיבית)
    periods: [zmanAllYear],
    patternRows,
    sedarim: [SEDER_1],
  });
  assert.deepEqual(day.sedarim, []);
});

// ─── טווח מרובה-ימים ────────────────────────────────────────────────────────

test("resolveDays: טווח של כמה ימים מחזיר רשומה לכל תאריך, בסדר עולה", () => {
  const days = resolveDays({
    from: "2026-01-04",
    to: "2026-01-06",
    periods: [],
    patternRows: [],
    dayOverrides: [],
    sederOverrides: [],
    sedarim: [],
  });
  assert.deepEqual(days.map((d) => d.date), ["2026-01-04", "2026-01-05", "2026-01-06"]);
});
