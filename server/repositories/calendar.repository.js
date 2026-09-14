import db from "../config/database.js";

// ─── periods (calendar_periods) ────────────────────────────────────────────

/** כל התקופות, ממוינות לפי start_date. */
export async function findAllPeriods(conn = db) {
  const [rows] = await conn.query(
    "SELECT * FROM calendar_periods ORDER BY start_date ASC",
  );
  return rows;
}

/** תקופה בודדת לפי id, או null. */
export async function findPeriodById(id, conn = db) {
  const [[row]] = await conn.query(
    "SELECT * FROM calendar_periods WHERE id = ?",
    [id],
  );
  return row ?? null;
}

/**
 * תקופה חופפת לטווח [startDate, endDate] (inclusive), לא כוללת excludeId.
 * שני טווחים סגורים חופפים כש- start_date <= endDate AND end_date >= startDate.
 */
export async function findOverlappingPeriod(startDate, endDate, excludeId, conn = db) {
  const conditions = ["start_date <= ?", "end_date >= ?"];
  const params = [endDate, startDate];
  if (excludeId != null) {
    conditions.push("id != ?");
    params.push(excludeId);
  }
  const [[row]] = await conn.query(
    `SELECT id, name, start_date, end_date FROM calendar_periods
     WHERE ${conditions.join(" AND ")}
     LIMIT 1`,
    params,
  );
  return row ?? null;
}

/** יצירת תקופה. מחזיר את ה-id החדש. */
export async function insertPeriod(
  { name, period_type, start_date, end_date, note, updated_by },
  conn = db,
) {
  const [result] = await conn.query(
    `INSERT INTO calendar_periods (name, period_type, start_date, end_date, note, updated_by)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [name, period_type, start_date, end_date, note ?? null, updated_by ?? null],
  );
  return result.insertId;
}

/** עריכת תקופה. מחזיר affectedRows. */
export async function updatePeriod(
  id,
  { name, period_type, start_date, end_date, note, updated_by },
  conn = db,
) {
  const [result] = await conn.query(
    `UPDATE calendar_periods
     SET name = ?, period_type = ?, start_date = ?, end_date = ?, note = ?, updated_by = ?
     WHERE id = ?`,
    [name, period_type, start_date, end_date, note ?? null, updated_by ?? null, id],
  );
  return result.affectedRows;
}

/** מחיקת תקופה. מחזיר affectedRows. overrides בתאריכים נשארים — עצמאיים (אין FK ביניהם). */
export async function deletePeriodById(id, conn = db) {
  const [result] = await conn.query(
    "DELETE FROM calendar_periods WHERE id = ?",
    [id],
  );
  return result.affectedRows;
}

/**
 * תקופות החופפות לטווח [from, to] (inclusive), ממוינות לפי start_date.
 * שימוש: calendar.resolver.js - הכרעת מצב-יום לכל תאריך בטווח.
 */
export async function findPeriodsInRange(from, to, conn = db) {
  const [rows] = await conn.query(
    `SELECT * FROM calendar_periods
     WHERE start_date <= ? AND end_date >= ?
     ORDER BY start_date ASC`,
    [to, from],
  );
  return rows;
}

// ─── weekly activity patterns (seder_activity_patterns) ───────────────────

/**
 * כל שורות התבנית לקבוצת סדרים, ממוינות `seder_id ASC, effective_from DESC` —
 * כך שהשורה האפקטיבית (העדכנית ביותר שאינה עתידית) היא הראשונה בכל קבוצת-סדר.
 * מערך ריק ל-sederIds ריק (בלי query).
 */
export async function findPatternsBySederIds(sederIds, conn = db) {
  if (!sederIds || sederIds.length === 0) return [];
  const placeholders = sederIds.map(() => "?").join(", ");
  const [rows] = await conn.query(
    `SELECT * FROM seder_activity_patterns
     WHERE seder_id IN (${placeholders})
     ORDER BY seder_id ASC, effective_from DESC`,
    sederIds,
  );
  return rows;
}

/** שורת תבנית בודדת לפי id, או null. */
export async function findPatternById(id, conn = db) {
  const [[row]] = await conn.query(
    "SELECT * FROM seder_activity_patterns WHERE id = ?",
    [id],
  );
  return row ?? null;
}

/** שורה קיימת לאותו (seder_id, effective_from), או null — pre-check ל-409 ידידותי. */
export async function findPatternByKey(sederId, effectiveFrom, conn = db) {
  const [[row]] = await conn.query(
    `SELECT id FROM seder_activity_patterns WHERE seder_id = ? AND effective_from = ?`,
    [sederId, effectiveFrom],
  );
  return row ?? null;
}

/** מספר שורות התבנית של סדר. מזין את שער-הרטרו: 0 = הגדרה ראשונה, ולכן תאריך-עבר מותר. */
export async function countPatternsBySeder(sederId, conn = db) {
  const [[row]] = await conn.query(
    "SELECT COUNT(*) AS total FROM seder_activity_patterns WHERE seder_id = ?",
    [sederId],
  );
  return Number(row?.total ?? 0);
}

/** יצירת שורת תבנית. מחזיר את ה-id החדש. */
export async function insertPattern(
  { seder_id, effective_from, sun, mon, tue, wed, thu, fri, sat, updated_by },
  conn = db,
) {
  const [result] = await conn.query(
    `INSERT INTO seder_activity_patterns
       (seder_id, effective_from, sun, mon, tue, wed, thu, fri, sat, updated_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [seder_id, effective_from, sun, mon, tue, wed, thu, fri, sat, updated_by ?? null],
  );
  return result.insertId;
}

/** עדכון שבעת דגלי-הימים של שורה קיימת. effective_from ו-seder_id הם זהות-השורה ואינם נכתבים. */
export async function updatePatternDays(
  id,
  { sun, mon, tue, wed, thu, fri, sat, updated_by },
  conn = db,
) {
  const [result] = await conn.query(
    `UPDATE seder_activity_patterns
     SET sun = ?, mon = ?, tue = ?, wed = ?, thu = ?, fri = ?, sat = ?, updated_by = ?
     WHERE id = ?`,
    [sun, mon, tue, wed, thu, fri, sat, updated_by ?? null, id],
  );
  return result.affectedRows;
}

/** מחיקת שורת תבנית לפי id (תיקון טעות). מחזיר affectedRows. */
export async function deletePatternById(id, conn = db) {
  const [result] = await conn.query(
    "DELETE FROM seder_activity_patterns WHERE id = ?",
    [id],
  );
  return result.affectedRows;
}

// ─── day overrides (calendar_day_overrides) ───────────────────────────────

/** override-ימים בטווח [from, to] (inclusive). */
export async function findDayOverridesInRange(from, to, conn = db) {
  const [rows] = await conn.query(
    "SELECT * FROM calendar_day_overrides WHERE date BETWEEN ? AND ?",
    [from, to],
  );
  return rows;
}

/** מחיקת override-יום לתאריך נתון (חלק מ-replace-מלא / ניקוי-יום). מחזיר affectedRows. */
export async function deleteDayOverrideByDate(date, conn = db) {
  const [result] = await conn.query(
    "DELETE FROM calendar_day_overrides WHERE date = ?",
    [date],
  );
  return result.affectedRows;
}

/** יצירת override-יום. מחזיר את ה-id החדש. */
export async function insertDayOverride(
  { date, day_type, reason, updated_by },
  conn = db,
) {
  const [result] = await conn.query(
    `INSERT INTO calendar_day_overrides (date, day_type, reason, updated_by)
     VALUES (?, ?, ?, ?)`,
    [date, day_type, reason ?? null, updated_by ?? null],
  );
  return result.insertId;
}

// ─── seder overrides (calendar_seder_overrides) ────────────────────────────

/** override-י-סדר בטווח [from, to] (inclusive). */
export async function findSederOverridesInRange(from, to, conn = db) {
  const [rows] = await conn.query(
    "SELECT * FROM calendar_seder_overrides WHERE date BETWEEN ? AND ?",
    [from, to],
  );
  return rows;
}

/** מחיקת כל ה-overrides של סדרים לתאריך נתון (חלק מ-replace-מלא / ניקוי-יום). מחזיר affectedRows. */
export async function deleteSederOverridesByDate(date, conn = db) {
  const [result] = await conn.query(
    "DELETE FROM calendar_seder_overrides WHERE date = ?",
    [date],
  );
  return result.affectedRows;
}

/** יצירת override-סדר-ביום. מחזיר את ה-id החדש. */
export async function insertSederOverride(
  { date, seder_id, is_canceled, start_time, end_time, note, updated_by },
  conn = db,
) {
  const [result] = await conn.query(
    `INSERT INTO calendar_seder_overrides
       (date, seder_id, is_canceled, start_time, end_time, note, updated_by)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [date, seder_id, is_canceled ? 1 : 0, start_time ?? null, end_time ?? null, note ?? null, updated_by ?? null],
  );
  return result.insertId;
}
