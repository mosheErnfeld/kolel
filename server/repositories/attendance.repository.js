import db from "../config/database.js";
import { ACTIVE_ON_DATE } from "../utils/validity.js";

/**
 * אברכים משויכים לסדר בתאריך נתון + נתוני session (בלי events).
 * "פעיל בתאריך" נקבע ע"י קיום תקופה ב-`avreich_active_periods` שמכילה את `date`
 * (EXISTS, לא JOIN — מונע כפילות שורות אם לאברך כמה תקופות).
 */
export async function findAssignedWithSessions(date, sederId) {
  const [rows] = await db.query(
    `SELECT
       a.id AS avreich_id, a.first_name, a.last_name,
       s.id AS session_id, s.session_date, s.note,
       sed.start_time AS seder_start_time,
       sed.end_time   AS seder_end_time
     FROM avreich_sedarim asdr
     JOIN avreichim a   ON a.id = asdr.avreich_id
     JOIN sedarim   sed ON sed.id = asdr.seder_id
     LEFT JOIN attendance_sessions s
       ON s.avreich_id = a.id
      AND s.seder_id   = asdr.seder_id
      AND s.session_date = ?
     WHERE asdr.seder_id = ?
       AND ${ACTIVE_ON_DATE("asdr")}
       AND EXISTS (
         SELECT 1 FROM avreich_active_periods ap
         WHERE ap.avreich_id = a.id AND ${ACTIVE_ON_DATE("ap")}
       )
     ORDER BY a.last_name, a.first_name`,
    [date, sederId, date, date, date, date],
  );
  return rows;
}

/** כל אירועי נוכחות לקבוצת sessions */
export async function findEventsBySessionIds(sessionIds) {
  if (!sessionIds.length) return [];
  const [rows] = await db.query(
    `SELECT id, session_id, event_type, event_time, source_method, note
     FROM attendance_events
     WHERE session_id IN (?)
     ORDER BY session_id, event_time ASC`,
    [sessionIds],
  );
  return rows;
}

/** אירועי נוכחות ל-session בודד */
export async function findEventsBySessionId(sessionId) {
  const [rows] = await db.query(
    `SELECT id, event_type, event_time, source_method
     FROM attendance_events
     WHERE session_id = ?
     ORDER BY event_time ASC`,
    [sessionId],
  );
  return rows;
}

/** חיפוש session קיים לפי מפתח ייחודי */
export async function findSessionByKey(avreichId, sederId, date) {
  const [[row]] = await db.query(
    `SELECT id, note FROM attendance_sessions
     WHERE avreich_id = ? AND seder_id = ? AND session_date = ?`,
    [avreichId, sederId, date],
  );
  return row ?? null;
}

/**
 * יצירת session חדש + הוספת אירועי כניסה/יציאה בטרנזקציה אחת.
 * מחזיר את ה-session_id שנוצר.
 */
export async function createSessionWithEvents(
  avreichId,
  sederId,
  date,
  note,
  userId,
  entryDatetime,
  exitDatetime,
  entryNote,
) {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const [sessionResult] = await conn.query(
      `INSERT INTO attendance_sessions
         (avreich_id, seder_id, session_date, note, updated_by)
       VALUES (?, ?, ?, ?, ?)`,
      [avreichId, sederId, date, note ?? null, userId ?? null],
    );
    const sessionId = sessionResult.insertId;

    await conn.query(
      `INSERT INTO attendance_events
         (session_id, event_type, event_time, source_method, note, updated_by)
       VALUES (?, 'entry', ?, 'manual', ?, ?)`,
      [sessionId, entryDatetime, entryNote ?? null, userId ?? null],
    );

    if (exitDatetime) {
      await conn.query(
        `INSERT INTO attendance_events
           (session_id, event_type, event_time, source_method, updated_by)
         VALUES (?, 'exit', ?, 'manual', ?)`,
        [sessionId, exitDatetime, userId ?? null],
      );
    }

    await conn.commit();
    return sessionId;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

/**
 * הוספת אירועי כניסה/יציאה ל-session קיים בטרנזקציה.
 */
export async function addEventsToSession(
  sessionId,
  userId,
  entryDatetime,
  exitDatetime,
  entryNote,
) {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    await conn.query(
      `INSERT INTO attendance_events
         (session_id, event_type, event_time, source_method, note, updated_by)
       VALUES (?, 'entry', ?, 'manual', ?, ?)`,
      [sessionId, entryDatetime, entryNote ?? null, userId ?? null],
    );

    if (exitDatetime) {
      await conn.query(
        `INSERT INTO attendance_events
           (session_id, event_type, event_time, source_method, updated_by)
         VALUES (?, 'exit', ?, 'manual', ?)`,
        [sessionId, exitDatetime, userId ?? null],
      );
    }

    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

/** נתוני סדר לצורך ולידציה */
export async function findSederById(sederId) {
  const [[row]] = await db.query(
    "SELECT id, name, start_time, end_time FROM sedarim WHERE id = ?",
    [sederId],
  );
  return row ?? null;
}

/** בדיקה שאברך משויך לסדר בתאריך נתון */
export async function isAvreichAssigned(avreichId, sederId, date) {
  const [[row]] = await db.query(
    `SELECT 1 FROM avreich_sedarim asdr
     WHERE asdr.avreich_id = ? AND asdr.seder_id = ?
       AND ${ACTIVE_ON_DATE("asdr")}`,
    [avreichId, sederId, date, date],
  );
  return !!row;
}

/**
 * שליפת אירוע entry לפי id, יחד עם נתוני ה-session (read-only JOIN בתוך אותו דומיין).
 * מחזיר null אם לא קיים או אם האירוע אינו מסוג entry.
 */
export async function findEntryEventById(entryId) {
  const [[row]] = await db.query(
    `SELECT
       e.id         AS entry_id,
       e.session_id,
       e.event_type,
       e.event_time AS entry_time,
       s.session_date,
       s.seder_id,
       s.avreich_id
     FROM attendance_events e
     JOIN attendance_sessions s ON s.id = e.session_id
     WHERE e.id = ?`,
    [entryId],
  );
  if (!row || row.event_type !== "entry") return null;
  return row;
}

/**
 * מציאת ה-exit הצמוד ל-entry: האירוע הראשון אחריו כרונולוגית באותו session.
 * אם זה exit — זה ה-exit של הזוג. אם זה entry או אם אין — אין exit (זוג פתוח).
 */
export async function findFollowingExit(sessionId, entryEventTime) {
  const [[row]] = await db.query(
    `SELECT id, event_type, event_time
     FROM attendance_events
     WHERE session_id = ? AND event_time > ?
     ORDER BY event_time ASC
     LIMIT 1`,
    [sessionId, entryEventTime],
  );
  if (!row || row.event_type !== "exit") return null;
  return { id: row.id, event_time: row.event_time };
}

/**
 * עדכון זוג בטרנזקציה:
 * - תמיד UPDATE על ה-entry.
 * - exitId === null && newExitDatetime === null   → אין מה לעשות ב-exit.
 * - exitId !== null && newExitDatetime === null   → DELETE ה-exit הקיים (הזוג נהפך לפתוח).
 * - exitId === null && newExitDatetime !== null   → INSERT exit חדש.
 * - exitId !== null && newExitDatetime !== null   → UPDATE ה-exit הקיים.
 */
export async function updatePairEvents(
  entryId,
  exitId,
  sessionId,
  newEntryDatetime,
  newExitDatetime,
  userId,
  entryNote,
) {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    await conn.query(
      `UPDATE attendance_events
         SET event_time = ?, source_method = 'manual', note = ?, updated_by = ?
       WHERE id = ?`,
      [newEntryDatetime, entryNote ?? null, userId ?? null, entryId],
    );

    if (exitId !== null && newExitDatetime === null) {
      await conn.query("DELETE FROM attendance_events WHERE id = ?", [exitId]);
    } else if (exitId === null && newExitDatetime !== null) {
      await conn.query(
        `INSERT INTO attendance_events
           (session_id, event_type, event_time, source_method, updated_by)
         VALUES (?, 'exit', ?, 'manual', ?)`,
        [sessionId, newExitDatetime, userId ?? null],
      );
    } else if (exitId !== null && newExitDatetime !== null) {
      await conn.query(
        `UPDATE attendance_events
           SET event_time = ?, source_method = 'manual', updated_by = ?
         WHERE id = ?`,
        [newExitDatetime, userId ?? null, exitId],
      );
    }

    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

/**
 * מחיקת זוג בטרנזקציה: ה-entry ואופציונלית ה-exit הצמוד.
 * לא מוחק את ה-attendance_session גם אם זה היה הזוג האחרון.
 */
export async function deletePairEvents(entryId, exitId) {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    if (exitId !== null) {
      await conn.query("DELETE FROM attendance_events WHERE id = ?", [exitId]);
    }
    await conn.query("DELETE FROM attendance_events WHERE id = ?", [entryId]);

    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

/**
 * שליפת כל האונסים לסדר/תאריך עם כל השדות החדשים.
 * read-only cross-domain JOIN ל-`users` (מדווח + מאשר) ו-`authorized_phones` — מותר ב-server.mdc.
 */
export async function findOnesByDateAndSeder(date, sederId) {
  const [rows] = await db.query(
    `SELECT
       o.id, o.avreich_id,
       o.ones_type, o.absent_from, o.absent_to,
       o.reason, o.status, o.form_submitted,
       o.source_method, o.created_at, o.reviewed_at,
       u.first_name  AS reporter_first_name,
       u.last_name   AS reporter_last_name,
       p.description AS phone_label,
       rv.first_name AS reviewer_first_name,
       rv.last_name  AS reviewer_last_name
     FROM attendance_ones o
     LEFT JOIN users u  ON u.id  = o.reported_by
     LEFT JOIN users rv ON rv.id = o.reviewed_by
     LEFT JOIN authorized_phones p ON p.id = o.authorized_phone_id
     WHERE o.ones_date = ? AND o.seder_id = ?
     ORDER BY o.avreich_id, o.absent_from ASC`,
    [date, sederId],
  );
  return rows;
}

/**
 * שליפת תקופת אונס בודדת לפי id — לשימוש לפני PATCH/DELETE.
 */
export async function findOnesById(id) {
  const [[row]] = await db.query(
    `SELECT
       id, avreich_id, seder_id, ones_date,
       ones_type, absent_from, absent_to,
       reason, status, form_submitted,
       source_method, authorized_phone_id,
       reported_by, reviewed_by, reviewed_at,
       updated_by
     FROM attendance_ones
     WHERE id = ?`,
    [id],
  );
  return row ?? null;
}

/**
 * שליפת תקופות אונס לבדיקות invariants (XOR, חפיפה).
 * excludeId — מחריג שורה בעריכה (לשימוש ב-PATCH).
 */
export async function findOnesPeriodsForKey(avreichId, sederId, date, excludeId) {
  const params = [avreichId, sederId, date];
  const excludeClause = excludeId != null ? " AND id != ?" : "";
  if (excludeId != null) params.push(excludeId);

  const [rows] = await db.query(
    `SELECT id, ones_type, absent_from, absent_to, status
     FROM attendance_ones
     WHERE avreich_id = ? AND seder_id = ? AND ones_date = ?${excludeClause}`,
    params,
  );
  return rows;
}

/** יצירת תקופת אונס חדשה. מחזיר את ה-id שנוצר. */
export async function createOnes({
  avreichId,
  sederId,
  date,
  onesType,
  absentFrom,
  absentTo,
  reason,
  sourceMethod,
  authorizedPhoneId,
  reportedBy,
  updatedBy,
}) {
  const [result] = await db.query(
    `INSERT INTO attendance_ones
       (avreich_id, seder_id, ones_date, ones_type,
        absent_from, absent_to, reason,
        source_method, authorized_phone_id, reported_by, updated_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      avreichId,
      sederId,
      date,
      onesType,
      absentFrom,
      absentTo,
      reason ?? null,
      sourceMethod,
      authorizedPhoneId ?? null,
      reportedBy ?? null,
      updatedBy ?? null,
    ],
  );
  return result.insertId;
}

/**
 * עדכון תקופת אונס — static UPDATE על כל השדות הניתנים לעריכה.
 * הקורא (service) מוזג מראש את כל הערכים לפני הקריאה.
 * reviewed_at מועבר כ-JS Date (TIMESTAMP) או null.
 */
export async function updateOnesById(id, {
  ones_type,
  absent_from,
  absent_to,
  reason,
  status,
  form_submitted,
  reviewed_by,
  reviewed_at,
  updated_by,
}) {
  await db.query(
    `UPDATE attendance_ones
     SET ones_type = ?, absent_from = ?, absent_to = ?,
         reason = ?, status = ?, form_submitted = ?,
         reviewed_by = ?, reviewed_at = ?,
         updated_by = ?
     WHERE id = ?`,
    [
      ones_type,
      absent_from,
      absent_to,
      reason ?? null,
      status,
      form_submitted,
      reviewed_by ?? null,
      reviewed_at ?? null,
      updated_by ?? null,
      id,
    ],
  );
}

/**
 * שליפת sessions לכל האברכים שהיו משויכים לסדר (חפיפה עם הטווח) + תקופות שיוך.
 * read-only cross-domain JOIN: avreich_sedarim, avreichim, sedarim, attendance_sessions.
 * אברך עם מספר תקופות שיוך → שורות לכל תקופה (ה-service מאחד לפי avreich_id).
 *
 * הסינון "פעיל בטווח" נעשה ע"י EXISTS על `avreich_active_periods` עם חפיפה
 * (`valid_from <= to AND (valid_to IS NULL OR valid_to >= from)`) — אברך מושבת
 * עדיין יוצג בדוחות לטווח שבו היה פעיל.
 */
export async function findSessionsInRange(sederId, from, to) {
  const [rows] = await db.query(
    `SELECT
       a.id           AS avreich_id,
       a.first_name,
       a.last_name,
       a.personal_code,
       s.id           AS session_id,
       s.session_date,
       sed.start_time AS seder_start_time,
       sed.end_time   AS seder_end_time,
       asdr.valid_from AS assignment_valid_from,
       asdr.valid_to   AS assignment_valid_to
     FROM avreich_sedarim asdr
     JOIN avreichim a   ON a.id = asdr.avreich_id
     JOIN sedarim   sed ON sed.id = asdr.seder_id
     LEFT JOIN attendance_sessions s
       ON  s.avreich_id  = a.id
       AND s.seder_id    = asdr.seder_id
       AND s.session_date BETWEEN ? AND ?
     WHERE asdr.seder_id = ?
       AND asdr.valid_from <= ?
       AND (asdr.valid_to IS NULL OR asdr.valid_to >= ?)
       AND EXISTS (
         SELECT 1 FROM avreich_active_periods ap
         WHERE ap.avreich_id = a.id
           AND ap.valid_from <= ?
           AND (ap.valid_to IS NULL OR ap.valid_to >= ?)
       )
     ORDER BY a.last_name, a.first_name, s.session_date`,
    [from, to, sederId, to, from, to, from],
  );
  return rows;
}
// NOTE: findSessionsInRange uses RANGE-overlap params (to,from), not ACTIVE_ON_DATE
// (single-date), so it intentionally keeps its inline inclusive predicate.

/**
 * שליפת רשומות אונס לסדר בטווח תאריכים — שדות מינימליים לחישוב סטטוס בלבד.
 * read-only, ללא JOIN לטבלאות חיצוניות.
 */
export async function findOnesInRange(sederId, from, to) {
  const [rows] = await db.query(
    `SELECT id, avreich_id, ones_date, ones_type, status, form_submitted
     FROM attendance_ones
     WHERE seder_id = ?
       AND ones_date BETWEEN ? AND ?`,
    [sederId, from, to],
  );
  return rows;
}

/**
 * תקופות אונס בטווח לסדר — כולל absent_from/absent_to (בניגוד ל-findOnesInRange),
 * לשימוש ייצוא הדוח שצריך לפצל אונס חלקי לשורה-לכל-תקופה.
 */
export async function findOnesInRangeWithTimes(sederId, from, to) {
  const [rows] = await db.query(
    `SELECT id, avreich_id, ones_date, ones_type, absent_from, absent_to, status, form_submitted, reason
     FROM attendance_ones
     WHERE seder_id = ?
       AND ones_date BETWEEN ? AND ?
     ORDER BY avreich_id, absent_from ASC`,
    [sederId, from, to],
  );
  return rows;
}

/** מחיקת תקופת אונס לפי id. מחזיר את affectedRows. */
export async function deleteOnesById(id) {
  const [result] = await db.query(
    "DELETE FROM attendance_ones WHERE id = ?",
    [id],
  );
  return result.affectedRows;
}

/**
 * מחזירה כניסות פתוחות (entry ללא exit עוקב) בסדרים שחלון הדיווח שלהם נסגר.
 *
 * פרמטרים:
 *   since     — "YYYY-MM-DD" תאריך מינימלי לחיפוש (Israel date, 7 ימים אחורה)
 *   nowIsrael — "YYYY-MM-DD HH:MM:SS" הזמן הנוכחי בשעון ישראל (עובר כ-bind param
 *               כדי להימנע מ-NOW() של MySQL שעלול להיות UTC)
 *
 * auto_exit_time מחושב ב-SQL: LEAST(entry + autoExitOffsetMinutes דק', סוף הסדר).
 * DATE_FORMAT אוכף string כדי שmysql2 לא יחזיר Date object על computed expression.
 */
export async function findOpenEntriesInClosedWindows(since, nowIsrael, autoExitOffsetMinutes) {
  const [rows] = await db.query(
    `SELECT
       ae.id         AS entry_id,
       ae.session_id,
       DATE_FORMAT(
         LEAST(
           DATE_ADD(ae.event_time, INTERVAL ? MINUTE),
           TIMESTAMP(asess.session_date, s.end_time)
         ),
         '%Y-%m-%d %H:%i:%s'
       ) AS auto_exit_time
     FROM attendance_events ae
     JOIN attendance_sessions asess ON asess.id = ae.session_id
     JOIN sedarim s                 ON s.id = asess.seder_id
     JOIN seder_policies sp         ON sp.seder_id = s.id AND sp.is_active = 1
     WHERE ae.event_type = 'entry'
       AND asess.session_date >= ?
       AND TIMESTAMP(asess.session_date, s.end_time)
             + INTERVAL sp.phone_window_after_minutes MINUTE < ?
       AND ae.event_time < TIMESTAMP(asess.session_date, s.end_time)
       AND NOT EXISTS (
         SELECT 1
         FROM attendance_events nxt
         WHERE nxt.session_id = ae.session_id
           AND nxt.event_time > ae.event_time
           AND nxt.event_type = 'exit'
           AND NOT EXISTS (
             SELECT 1
             FROM attendance_events mid
             WHERE mid.session_id = ae.session_id
               AND mid.event_time > ae.event_time
               AND mid.event_time < nxt.event_time
               AND mid.event_type = 'entry'
           )
       )`,
    [autoExitOffsetMinutes, since, nowIsrael],
  );
  return rows;
}

/**
 * מוסיף אירוע יציאה אוטומטית לsession קיים.
 * exitDatetime — מחרוזת "YYYY-MM-DD HH:MM:SS" (Israel local time).
 */
export async function insertAutoExitEvent(sessionId, exitDatetime) {
  await db.query(
    `INSERT IGNORE INTO attendance_events
       (session_id, event_type, event_time, source_method)
     VALUES (?, 'exit', ?, 'auto')`,
    [sessionId, exitDatetime],
  );
}

/** האם authorized_phone_id שימש ב-events או ב-ones (read-only, עוצר בראשון). */
export async function existsByAuthorizedPhone(phoneId) {
  const [[row]] = await db.query(
    `SELECT
       EXISTS(SELECT 1 FROM attendance_events WHERE authorized_phone_id = ?)
       OR EXISTS(SELECT 1 FROM attendance_ones WHERE authorized_phone_id = ?) AS has_usage`,
    [phoneId, phoneId],
  );
  return Boolean(row.has_usage);
}
