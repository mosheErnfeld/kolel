import db from "../config/database.js";
import {
  ACTIVE_ON_DATE,
  NOT_ENDED,
  effectivePeriodColumn,
} from "../utils/validity.js";

/**
 * רשימה קלה של כל הסדרים עם COUNT של אברכים בשיוך פעיל (inclusive — שיוך שמסתיים
 * היום עדיין נספר; כולל שיוך עתידי). `COUNT(DISTINCT)` כדי לא לנפח אם לאברך כמה
 * שורות-שיוך לא-מסתיימות לאותו סדר. `today` = "YYYY-MM-DD" (todayInIsrael()).
 */
export async function findAll(today) {
  if (!today) {
    throw new Error("sederRepo.findAll: 'today' is required");
  }
  const [rows] = await db.query(
    `SELECT s.*,
            COUNT(DISTINCT asrel.avreich_id) AS avreichim_count
     FROM sedarim s
     LEFT JOIN avreich_sedarim asrel
       ON asrel.seder_id = s.id AND ${NOT_ENDED("asrel")}
     GROUP BY s.id
     ORDER BY s.start_time ASC`,
    [today],
  );
  return rows;
}

/** סדר בודד עם מדיניות (ללא אברכים) */
export async function findById(id) {
  const [[seder]] = await db.query("SELECT * FROM sedarim WHERE id = ?", [id]);
  if (!seder) return null;

  const [[policy]] = await db.query(
    "SELECT * FROM seder_policies WHERE seder_id = ?",
    [id],
  );

  return { ...seder, policy: policy ?? null };
}

/**
 * אברכים משויכים לסדר. includeHistory=true מחזיר גם שיוכים שהסתיימו.
 * ברירת מחדל — שיוך שעדיין לא הסתיים (פעיל/פעיל-עד/עתידי), inclusive.
 * לכל אברך מוחזרים גם `is_active` (פעיל היום) וגם `effective_period_*` (לתג סטטוס
 * בכולל, זהה לרשימת האברכים). `today` חייב להיות "YYYY-MM-DD" (todayInIsrael()).
 *
 * סדר פרמטרים: is_active (2), effective_from (1), effective_to (1), sederId (1),
 * ואם לא-היסטוריה — NOT_ENDED('asrel') (1).
 */
export async function findAvreichimBySederId(sederId, { includeHistory = false, today } = {}) {
  if (!today) {
    throw new Error("sederRepo.findAvreichimBySederId: 'today' is required");
  }
  const effectiveFrom = effectivePeriodColumn({
    table: "avreich_active_periods",
    fkColumn: "avreich_id",
    parentAlias: "a",
    column: "valid_from",
  });
  const effectiveTo = effectivePeriodColumn({
    table: "avreich_active_periods",
    fkColumn: "avreich_id",
    parentAlias: "a",
    column: "valid_to",
  });
  const params = [today, today, today, today, sederId];
  let historyFilter = "";
  if (!includeHistory) {
    historyFilter = ` AND ${NOT_ENDED("asrel")}`;
    params.push(today);
  }
  const [rows] = await db.query(
    `SELECT a.id, a.personal_code, a.first_name, a.last_name,
            EXISTS (
              SELECT 1 FROM avreich_active_periods ap
              WHERE ap.avreich_id = a.id AND ${ACTIVE_ON_DATE("ap")}
            ) AS is_active,
            ${effectiveFrom} AS effective_period_valid_from,
            ${effectiveTo} AS effective_period_valid_to,
            asrel.id AS assignment_id, asrel.valid_from, asrel.valid_to
     FROM avreich_sedarim asrel
     INNER JOIN avreichim a ON a.id = asrel.avreich_id
     WHERE asrel.seder_id = ?${historyFilter}
     ORDER BY asrel.valid_to IS NULL DESC, a.last_name ASC, a.first_name ASC`,
    params,
  );
  return rows;
}

/** יצירת סדר */
export async function insert({ name, start_time, end_time, description, is_active }) {
  const [result] = await db.query(
    "INSERT INTO sedarim (name, start_time, end_time, description, is_active) VALUES (?, ?, ?, ?, ?)",
    [name, start_time, end_time, description ?? null, is_active ?? 1],
  );
  return result.insertId;
}

/** עריכת סדר */
export async function update(id, { name, start_time, end_time, description, is_active }) {
  const [result] = await db.query(
    "UPDATE sedarim SET name = ?, start_time = ?, end_time = ?, description = ?, is_active = ? WHERE id = ?",
    [name, start_time, end_time, description ?? null, is_active, id],
  );
  return result.affectedRows;
}

/**
 * רשימה בסיסית (id, name, start_time, end_time) של סדרים פעילים — לצריכה חוצת-דומיין
 * (למשל calendar) שצריכה רק זהות/שעות-בסיס, בלי כל השדות של `findAll`.
 */
export async function findActiveBasic(conn = db) {
  const [rows] = await conn.query(
    "SELECT id, name, start_time, end_time FROM sedarim WHERE is_active = 1 ORDER BY start_time ASC",
  );
  return rows;
}

/** אותה צורה כמו findActiveBasic, בלי סינון is_active - לצרכנים שצריכים גם סדר מושבת. */
export async function findAllBasic(conn = db) {
  const [rows] = await conn.query(
    "SELECT id, name, start_time, end_time FROM sedarim ORDER BY start_time ASC",
  );
  return rows;
}

/** מחיקת סדר */
export async function deleteById(id) {
  const [result] = await db.query("DELETE FROM sedarim WHERE id = ?", [id]);
  return result.affectedRows;
}

/** upsert מדיניות (INSERT ... ON DUPLICATE KEY UPDATE) */
export async function upsertPolicy(
  sederId,
  { phone_window_before_minutes, phone_window_after_minutes, is_active },
) {
  await db.query(
    `INSERT INTO seder_policies
       (seder_id, phone_window_before_minutes, phone_window_after_minutes, is_active)
     VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       phone_window_before_minutes = VALUES(phone_window_before_minutes),
       phone_window_after_minutes  = VALUES(phone_window_after_minutes),
       is_active                   = VALUES(is_active)`,
    [
      sederId,
      phone_window_before_minutes,
      phone_window_after_minutes,
      is_active ?? 1,
    ],
  );
}

/** שיוך אברך לסדר עם תאריך התחלה */
export async function assignAvreich(sederId, avreichId, validFrom) {
  const [result] = await db.query(
    "INSERT INTO avreich_sedarim (seder_id, avreich_id, valid_from) VALUES (?, ?, ?)",
    [sederId, avreichId, validFrom],
  );
  return result.insertId;
}

/** סגירת שיוך פעיל (soft delete) — מחזיר affectedRows */
export async function unassignAvreich(sederId, avreichId, validTo) {
  const [result] = await db.query(
    `UPDATE avreich_sedarim
     SET valid_to = ?
     WHERE seder_id = ? AND avreich_id = ? AND valid_to IS NULL`,
    [validTo, sederId, avreichId],
  );
  return result.affectedRows;
}

/** שיוך פעיל לזוג (אברך, סדר) — null אם אין */
export async function findActiveAssignment(avreichId, sederId) {
  const [[row]] = await db.query(
    `SELECT id, avreich_id, seder_id, valid_from, valid_to
     FROM avreich_sedarim
     WHERE avreich_id = ? AND seder_id = ? AND valid_to IS NULL`,
    [avreichId, sederId],
  );
  return row ?? null;
}

/** שיוך בודד לפי id */
export async function findAssignmentById(assignmentId) {
  const [[row]] = await db.query(
    `SELECT id, avreich_id, seder_id, valid_from, valid_to
     FROM avreich_sedarim WHERE id = ?`,
    [assignmentId],
  );
  return row ?? null;
}

/**
 * בדיקת חפיפת טווחים — מחזיר שורה חופפת או null.
 * שני טווחים חופפים אם: existingFrom <= newTo AND existingTo >= newFrom.
 * newTo=null (שיוך פעיל) = אינסוף → כל שורה שה-valid_to שלה >= newFrom חופפת.
 */
export async function findOverlappingAssignment(avreichId, sederId, newFrom, newTo, excludeId) {
  const conditions = ["avreich_id = ?", "seder_id = ?"];
  const params = [avreichId, sederId];

  if (newTo != null) {
    conditions.push("valid_from <= ?");
    params.push(newTo);
  }

  conditions.push("(valid_to IS NULL OR valid_to >= ?)");
  params.push(newFrom);

  if (excludeId != null) {
    conditions.push("id != ?");
    params.push(excludeId);
  }

  const [[row]] = await db.query(
    `SELECT id, valid_from, valid_to
     FROM avreich_sedarim
     WHERE ${conditions.join(" AND ")}
     LIMIT 1`,
    params,
  );
  return row ?? null;
}

/** עדכון תאריכי שיוך */
export async function updateAssignment(assignmentId, { validFrom, validTo }) {
  const [result] = await db.query(
    `UPDATE avreich_sedarim
     SET valid_from = ?, valid_to = ?
     WHERE id = ?`,
    [validFrom, validTo, assignmentId],
  );
  return result.affectedRows;
}

/**
 * סוגר כל שיוך פעיל (`valid_to IS NULL`) של אברך עם `valid_to = ?`.
 * תנאי `valid_from <= ?` מבטיח שלא ניצור `valid_to < valid_from` במצב חריג —
 * אך הקורא (seder.service.closeAndPurgeAssignmentsForAvreich) מבצע
 * `deleteFutureAssignments` קודם, כך שתנאי זה הוא רק defense-in-depth.
 *
 * connection אופציונלי — לרוץ בתוך הטרנזקציה של `avreich.service.deactivate`.
 */
export async function closeAllActiveAssignments(avreichId, validTo, conn = db) {
  const [result] = await conn.query(
    `UPDATE avreich_sedarim
     SET valid_to = ?
     WHERE avreich_id = ? AND valid_to IS NULL AND valid_from <= ?`,
    [validTo, avreichId, validTo],
  );
  return result.affectedRows;
}

/**
 * מוחק שיוכים עתידיים של אברך (`valid_from > afterDate`).
 * חייב לרוץ **לפני** closeAllActiveAssignments, כדי שלא ניצור שיוך עם
 * `valid_from > valid_to` בעת ההשבתה.
 *
 * connection אופציונלי — לרוץ בתוך הטרנזקציה של `avreich.service.deactivate`.
 */
export async function deleteFutureAssignments(avreichId, afterDate, conn = db) {
  const [result] = await conn.query(
    `DELETE FROM avreich_sedarim
     WHERE avreich_id = ? AND valid_from > ?`,
    [avreichId, afterDate],
  );
  return result.affectedRows;
}
