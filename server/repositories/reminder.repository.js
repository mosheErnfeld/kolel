import db from "../config/database.js";

/**
 * Reminders repository — שתי טבלאות:
 *   - reminder_streams  (זרם פר אונס/בונוס; bonus_key הוא generated column)
 *   - reminder_schedule (לוח פר זרם; FK ל-stream עם ON DELETE CASCADE)
 *
 * אחרי refactor 6.x:
 *   - `period_target` לא קיים יותר על `reminder_streams` — הוא חי על כל
 *     שורת `reminder_schedule`.
 *   - `reminder_schedule` משתמשת ב-`effective_from DATE` (UNIQUE עם stream_id)
 *     במקום `(year, month)`. snap לפי frequency נעשה בשירות (ראה
 *     `snapEffectiveFrom` ב-`server/utils/time.js`).
 *
 * כל הפונקציות מקבלות פרמטר אחרון `conn = db` (default = pool) כדי לאפשר
 * שיתוף טרנזקציה עם דומיינים אחרים (למשל bonus.service ביצירה/מחיקה).
 */

// ─── reminder_streams ────────────────────────────────────────────────────────

/**
 * רשימת כל הזרמים עם metadata של בונוס (ones נשאר; bonus רק אם is_active=1).
 * JOIN ל-bonus_types הוא read-only cross-domain — מותר ב-server.mdc.
 */
export async function findAllStreams(conn = db) {
  const [rows] = await conn.query(
    `SELECT
       s.id,
       s.stream_kind,
       s.bonus_type_id,
       s.enabled,
       s.created_at,
       s.updated_at,
       bt.code        AS bonus_code,
       bt.name        AS bonus_name,
       bt.frequency   AS bonus_frequency,
       bt.scope       AS bonus_scope
     FROM reminder_streams s
     LEFT JOIN bonus_types bt ON bt.id = s.bonus_type_id
     WHERE s.stream_kind = 'ones'
        OR (s.stream_kind = 'bonus' AND bt.is_active = 1)
     ORDER BY s.stream_kind ASC, bt.frequency ASC, s.id ASC`,
  );
  return rows;
}

export async function findStreamById(id, conn = db) {
  const [rows] = await conn.query(
    `SELECT
       s.id,
       s.stream_kind,
       s.bonus_type_id,
       s.enabled,
       s.created_at,
       s.updated_at,
       bt.code        AS bonus_code,
       bt.name        AS bonus_name,
       bt.frequency   AS bonus_frequency,
       bt.scope       AS bonus_scope,
       bt.is_active   AS bonus_is_active
     FROM reminder_streams s
     LEFT JOIN bonus_types bt ON bt.id = s.bonus_type_id
     WHERE s.id = ?`,
    [id],
  );
  return rows[0] ?? null;
}

export async function findStreamByBonusTypeId(bonusTypeId, conn = db) {
  const [rows] = await conn.query(
    `SELECT id, stream_kind, bonus_type_id, enabled,
            created_at, updated_at
     FROM reminder_streams
     WHERE bonus_type_id = ?`,
    [bonusTypeId],
  );
  return rows[0] ?? null;
}

/**
 * INSERT לזרם — bonus_key הוא generated column ולכן לא נכלל ב-INSERT.
 */
export async function insertStream(
  { stream_kind, bonus_type_id, enabled },
  conn = db,
) {
  const [result] = await conn.query(
    `INSERT INTO reminder_streams (stream_kind, bonus_type_id, enabled)
     VALUES (?, ?, ?)`,
    [stream_kind, bonus_type_id ?? null, enabled ? 1 : 0],
  );
  return result.insertId;
}

export async function updateStream(id, { enabled }, conn = db) {
  if (enabled === undefined) return 0;
  const [result] = await conn.query(
    `UPDATE reminder_streams SET enabled = ? WHERE id = ?`,
    [enabled ? 1 : 0, id],
  );
  return result.affectedRows;
}

/**
 * מחיקת זרם — שורות reminder_schedule נמחקות אוטומטית בזכות
 * fk_reminder_schedule_stream ON DELETE CASCADE.
 * נקרא רק מ-bonus.service.deleteBonusType (בתוך טרנזקציה) לפני hard delete,
 * וכעת גם מ-reminder.service.resetStreamForBonus ב-frequency change.
 */
export async function deleteStream(id, conn = db) {
  const [result] = await conn.query(
    `DELETE FROM reminder_streams WHERE id = ?`,
    [id],
  );
  return result.affectedRows;
}

// ─── reminder_schedule ───────────────────────────────────────────────────────

/**
 * השורה האפקטיבית של זרם נכון ל-`today` נתון:
 *   השורה האחרונה עם `effective_from <= today`.
 *
 * `today` מועבר במפורש מהשירות (תמיד `todayInIsrael()`) — אין שימוש ב-`CURDATE()`
 * כדי לא להיות תלוי ב-MySQL session `time_zone`.
 */
export async function findEffectiveScheduleByStream(streamId, today, conn = db) {
  const [rows] = await conn.query(
    `SELECT id, stream_id, effective_from, reminder_day, period_target, note,
            updated_by, created_at, updated_at
     FROM reminder_schedule
     WHERE stream_id = ?
       AND effective_from <= ?
     ORDER BY effective_from DESC
     LIMIT 1`,
    [streamId, today],
  );
  return rows[0] ?? null;
}

/**
 * היסטוריית הלוח של זרם — JOIN ל-users ל-updated_by_name.
 * ממוין effective_from DESC.
 */
export async function findScheduleByStreamId(streamId, conn = db) {
  const [rows] = await conn.query(
    `SELECT
       rs.id, rs.stream_id, rs.effective_from, rs.reminder_day,
       rs.period_target, rs.note,
       rs.updated_by, rs.created_at, rs.updated_at,
       u.first_name AS updated_by_first_name,
       u.last_name  AS updated_by_last_name
     FROM reminder_schedule rs
     LEFT JOIN users u ON u.id = rs.updated_by
     WHERE rs.stream_id = ?
     ORDER BY rs.effective_from DESC`,
    [streamId],
  );
  return rows;
}

export async function findScheduleEntryById(id, conn = db) {
  const [rows] = await conn.query(
    `SELECT id, stream_id, effective_from, reminder_day, period_target, note,
            updated_by, created_at, updated_at
     FROM reminder_schedule
     WHERE id = ?`,
    [id],
  );
  return rows[0] ?? null;
}

export async function insertScheduleEntry(
  { stream_id, effective_from, reminder_day, period_target, note, updated_by },
  conn = db,
) {
  const [result] = await conn.query(
    `INSERT INTO reminder_schedule
       (stream_id, effective_from, reminder_day, period_target, note, updated_by)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      stream_id,
      effective_from,
      reminder_day,
      period_target,
      note ?? null,
      updated_by ?? null,
    ],
  );
  return result.insertId;
}

export async function updateScheduleEntry(
  id,
  { reminder_day, note, period_target, updated_by },
  conn = db,
) {
  const sets = [];
  const params = [];
  if (reminder_day !== undefined) {
    sets.push("reminder_day = ?");
    params.push(reminder_day);
  }
  if (note !== undefined) {
    sets.push("note = ?");
    params.push(note ?? null);
  }
  if (period_target !== undefined) {
    sets.push("period_target = ?");
    params.push(period_target);
  }
  sets.push("updated_by = ?");
  params.push(updated_by ?? null);
  params.push(id);
  const [result] = await conn.query(
    `UPDATE reminder_schedule SET ${sets.join(", ")} WHERE id = ?`,
    params,
  );
  return result.affectedRows;
}

export async function deleteScheduleEntry(id, conn = db) {
  const [result] = await conn.query(
    `DELETE FROM reminder_schedule WHERE id = ?`,
    [id],
  );
  return result.affectedRows;
}
