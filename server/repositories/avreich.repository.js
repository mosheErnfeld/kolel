import db from "../config/database.js";
import {
  ACTIVE_ON_DATE,
  NOT_ENDED,
  effectivePeriodColumn,
} from "../utils/validity.js";

// ────────────────────────────────────────────────────────────────
// Helpers
// ────────────────────────────────────────────────────────────────

/**
 * רשימה מפורשת של עמודות `avreichim` שמוחזרות ל-API. לא כוללת את עמודת `is_active`
 * הישנה (שתימחק מה-DB ב-SQL הסופי) — במקומה מתווספת `is_active` כ-derived field
 * מ-`avreich_active_periods`.
 *
 * אם תתווסף עמודה חדשה ל-avreichim בעתיד, יש להוסיפה גם כאן.
 */
const AVREICH_COLUMNS = `
  a.id, a.personal_code, a.first_name, a.last_name, a.id_number,
  a.phone, a.phone_2, a.email, a.city, a.street, a.house_number, a.note,
  a.created_at, a.updated_at, a.updated_by
`;

/**
 * האברך פעיל **היום** (inclusive) — קיימת תקופה שמכילה את היום. גבול inclusive:
 * יום ההשבתה עצמו (valid_to == today) עדיין נחשב פעיל; רק מ-valid_to+1 לא-פעיל.
 * משתמש בבנאי-הפרדיקטים המשותף (`utils/validity.js`) — מקור-אמת יחיד לגבול.
 */
const IS_ACTIVE_EXISTS = `EXISTS (
    SELECT 1 FROM avreich_active_periods ap
    WHERE ap.avreich_id = a.id AND ${ACTIVE_ON_DATE("ap")}
  )`;

/** קיימת תקופה שעדיין לא הסתיימה (פעיל/פעיל-עד/עתידי) — לסינון רשימת ברירת המחדל. */
const NOT_ENDED_EXISTS = `EXISTS (
    SELECT 1 FROM avreich_active_periods ap
    WHERE ap.avreich_id = a.id AND ${NOT_ENDED("ap")}
  )`;

/**
 * עמודות `effective_period_*` — התקופה ה"אפקטיבית": ה-NOT_ENDED המוקדמת ביותר.
 * כשהאברך פעיל/פעיל-עד = התקופה הנוכחית; כשעתידי = התקופה העתידית; NULL רק כשלא-פעיל.
 * הלקוח מסווג ממנה את 4 המצבים (future/active/ending/ended), זהה לשיוך-לסדר.
 */
const EFFECTIVE_PERIOD_FROM = effectivePeriodColumn({
  table: "avreich_active_periods",
  fkColumn: "avreich_id",
  parentAlias: "a",
  column: "valid_from",
});
const EFFECTIVE_PERIOD_TO = effectivePeriodColumn({
  table: "avreich_active_periods",
  fkColumn: "avreich_id",
  parentAlias: "a",
  column: "valid_to",
});

const SELECT_AVREICH_WITH_IS_ACTIVE = `
  SELECT ${AVREICH_COLUMNS},
    (${IS_ACTIVE_EXISTS}) AS is_active,
    ${EFFECTIVE_PERIOD_FROM} AS effective_period_valid_from,
    ${EFFECTIVE_PERIOD_TO} AS effective_period_valid_to
  FROM avreichim a
`;

// ה-SELECT לעיל צורך פרמטרים לפי הסדר: is_active (2 = ACTIVE_ON_DATE),
// effective_period_valid_from (1 = NOT_ENDED), effective_period_valid_to (1) → 4.
function selectDerivedParams(today) {
  return [today, today, today, today];
}

// ────────────────────────────────────────────────────────────────
// Read
// ────────────────────────────────────────────────────────────────

/**
 * רשימת אברכים. ברירת מחדל — כל מי שעדיין לא הסתיים (פעיל/פעיל-עד/עתידי), כך שאברך
 * שהופעל לתאריך עתידי מופיע גם הוא. `today` חייב להיות "YYYY-MM-DD" (todayInIsrael()).
 *
 * שאילתה: SELECT עם derived is_active + effective_period_* + WHERE EXISTS לסינון.
 * שימוש ב-EXISTS לא JOIN — מונע כפילויות אם יש כמה תקופות לאותו אברך.
 */
export async function findAll({ includeInactive = false, today }) {
  if (!today) {
    throw new Error("avreichRepo.findAll: 'today' is required");
  }
  const params = selectDerivedParams(today);
  let sql = SELECT_AVREICH_WITH_IS_ACTIVE;
  if (!includeInactive) {
    sql += ` WHERE ${NOT_ENDED_EXISTS}`;
    params.push(today);
  }
  sql += ` ORDER BY a.last_name ASC, a.first_name ASC`;
  const [rows] = await db.query(sql, params);
  return rows;
}

/** אברך בודד עם derived is_active. */
export async function findById(id, today) {
  if (!today) {
    throw new Error("avreichRepo.findById: 'today' is required");
  }
  const [rows] = await db.query(
    `${SELECT_AVREICH_WITH_IS_ACTIVE} WHERE a.id = ?`,
    [...selectDerivedParams(today), id],
  );
  return rows[0] ?? null;
}

/** קודי-אישיים קיימים — לבדיקת ייחודיות בייבוא bulk. אינו מסונן לפי is_active. */
export async function findAllPersonalCodes() {
  const [rows] = await db.query(
    "SELECT personal_code FROM avreichim WHERE personal_code IS NOT NULL",
  );
  return new Set(rows.map((r) => r.personal_code));
}

// ────────────────────────────────────────────────────────────────
// Active periods — read
// ────────────────────────────────────────────────────────────────

/** התקופה הפתוחה (`valid_to IS NULL`) שכבר התחילה — לשימוש deactivate/reactivate בלבד. */
export async function findCurrentPeriod(avreichId, today) {
  const [[row]] = await db.query(
    `SELECT id, avreich_id, valid_from, valid_to, deactivated_by, created_at
     FROM avreich_active_periods
     WHERE avreich_id = ?
       AND valid_to IS NULL
       AND valid_from <= ?
     LIMIT 1`,
    [avreichId, today],
  );
  return row ?? null;
}

/** כל התקופות של אברך, ממוין מהישן לחדש. לתצוגת היסטוריה ב-getById. */
export async function findPeriods(avreichId) {
  const [rows] = await db.query(
    `SELECT id, valid_from, valid_to, deactivated_by, created_at
     FROM avreich_active_periods
     WHERE avreich_id = ?
     ORDER BY valid_from ASC, id ASC`,
    [avreichId],
  );
  return rows;
}

/**
 * שורת התקופה ה**מלאה** שמכילה תאריך נתון (inclusive). לכל היותר אחת (תקופות לא חופפות).
 * משמש את `cancelDeactivation` כדי לזהות את התקופה הנוכחית ולבדוק אם נקבע לה `valid_to`
 * (= השבתה מתוזמנת/היום, שניתן לבטל) או שהיא פתוחה (אין מה לבטל).
 */
export async function findPeriodRowContainingDate(avreichId, date) {
  const [[row]] = await db.query(
    `SELECT id, avreich_id, valid_from, valid_to, deactivated_by, created_at
     FROM avreich_active_periods
     WHERE avreich_id = ?
       AND valid_from <= ?
       AND (valid_to IS NULL OR valid_to >= ?)
     ORDER BY valid_from DESC
     LIMIT 1`,
    [avreichId, date, date],
  );
  return row ?? null;
}

/** האם אברך היה פעיל בתאריך נתון — period.valid_from <= date <= valid_to (או NULL). */
export async function findPeriodContainingDate(avreichId, date) {
  const [[row]] = await db.query(
    `SELECT 1
     FROM avreich_active_periods
     WHERE avreich_id = ?
       AND valid_from <= ?
       AND (valid_to IS NULL OR valid_to >= ?)
     LIMIT 1`,
    [avreichId, date, date],
  );
  return !!row;
}

/**
 * האם תקופת פעילות כלשהי של האברך חופפת את הטווח [from, to].
 * שימושי לבונוסים שבועיים/חודשיים — נדרשת חפיפה ולו של יום אחד.
 */
export async function periodOverlapsRange(avreichId, from, to) {
  const [[row]] = await db.query(
    `SELECT 1
     FROM avreich_active_periods
     WHERE avreich_id = ?
       AND valid_from <= ?
       AND (valid_to IS NULL OR valid_to >= ?)
     LIMIT 1`,
    [avreichId, to, from],
  );
  return !!row;
}

/**
 * בודק אם תקופה חדשה `[validFrom, NULL]` תחפוף לתקופה כלשהי קיימת.
 * שני טווחים `[a, b]` ו-`[c, ∞)` חופפים אם `b IS NULL OR b >= c`.
 * → קיימת תקופה חופפת אם `valid_to IS NULL OR valid_to >= validFrom`.
 *
 * שימוש: לפני הפעלה מחדש, מונע יצירת תקופות פתוחות מרובות / חפיפה עם
 * תקופה עתידית מתוזמנת.
 */
export async function findPeriodOverlappingWithOpenFrom(avreichId, validFrom) {
  const [[row]] = await db.query(
    `SELECT id, valid_from, valid_to
     FROM avreich_active_periods
     WHERE avreich_id = ?
       AND (valid_to IS NULL OR valid_to >= ?)
     ORDER BY valid_from ASC
     LIMIT 1`,
    [avreichId, validFrom],
  );
  return row ?? null;
}

// ────────────────────────────────────────────────────────────────
// Conflicts — read (לולידציית `deactivated_at` בעבר)
// ────────────────────────────────────────────────────────────────

/**
 * סופר רשומות שיווצרו אחרי `deactivatedAt` (= "אחרי הסגירה ולפני היום").
 * מחזיר ספירות בלבד — UI יציג טקסט כללי "יש דיווחים מאוחרים יותר".
 *
 * weekly: סוף השבוע = שבת = `report_date + ((5 - WEEKDAY + 7) MOD 7)` ימים.
 *         WEEKDAY: Mon=0..Sun=6, Sat=5. Saturday תואם 5-WEEKDAY=0 (אותו יום) ✓.
 *         אם report_date=Sunday → +6 ימים = שבת הבאה (מתואם עם normalizeToWeekThursday
 *         שמחשיב Sun-Thu כשבוע הבא).
 * monthly: סוף החודש = LAST_DAY(report_date).
 * one_time / daily: report_date עצמו.
 *
 * חשבון תאריכים ב-MySQL (DATE_ADD/LAST_DAY/WEEKDAY) — ללא תלות ב-session TZ.
 */
export async function countConflictsAfterDate(avreichId, deactivatedAt) {
  const [[sessionsRow]] = await db.query(
    `SELECT COUNT(*) AS cnt FROM attendance_sessions
     WHERE avreich_id = ? AND session_date > ?`,
    [avreichId, deactivatedAt],
  );

  const [[onesRow]] = await db.query(
    `SELECT COUNT(*) AS cnt FROM attendance_ones
     WHERE avreich_id = ? AND ones_date > ?`,
    [avreichId, deactivatedAt],
  );

  const [bonusRows] = await db.query(
    `SELECT bt.frequency,
            SUM(
              CASE
                WHEN bt.frequency IN ('daily', 'one_time') AND r.report_date > ? THEN 1
                WHEN bt.frequency = 'monthly' AND LAST_DAY(r.report_date) > ? THEN 1
                WHEN bt.frequency = 'weekly'
                     AND DATE_ADD(r.report_date, INTERVAL ((5 - WEEKDAY(r.report_date) + 7) MOD 7) DAY) > ?
                     THEN 1
                ELSE 0
              END
            ) AS cnt
     FROM avreich_bonus_reports r
     JOIN bonus_types bt ON bt.id = r.bonus_type_id
     WHERE r.avreich_id = ?
     GROUP BY bt.frequency`,
    [deactivatedAt, deactivatedAt, deactivatedAt, avreichId],
  );

  const bonusCounts = { daily: 0, weekly: 0, monthly: 0, one_time: 0 };
  for (const row of bonusRows) {
    bonusCounts[row.frequency] = Number(row.cnt) || 0;
  }

  return {
    sessions: Number(sessionsRow.cnt) || 0,
    ones: Number(onesRow.cnt) || 0,
    bonuses: bonusCounts,
  };
}

// ────────────────────────────────────────────────────────────────
// Write (avreichim)
// ────────────────────────────────────────────────────────────────

/**
 * INSERT אברך חדש. מקבל connection אופציונלי — מאפשר לשירות לעטוף עם INSERT period
 * באותה טרנזקציה.
 */
export async function create(payload, conn = db) {
  const {
    personal_code,
    first_name,
    last_name,
    id_number,
    phone,
    phone_2,
    email,
    city,
    street,
    house_number,
    note,
  } = payload;
  const [result] = await conn.query(
    `INSERT INTO avreichim (personal_code, first_name, last_name, id_number, phone, phone_2, email, city, street, house_number, note)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      personal_code,
      first_name,
      last_name,
      id_number,
      phone,
      phone_2,
      email,
      city,
      street,
      house_number,
      note,
    ],
  );
  return result;
}

export async function updateById(id, {
  personal_code,
  first_name,
  last_name,
  id_number,
  phone,
  phone_2,
  email,
  city,
  street,
  house_number,
  note,
}) {
  const [result] = await db.query(
    `UPDATE avreichim
     SET personal_code=?, first_name=?, last_name=?, id_number=?, phone=?, phone_2=?,
         email=?, city=?, street=?, house_number=?, note=?
     WHERE id=?`,
    [
      personal_code,
      first_name,
      last_name,
      id_number,
      phone,
      phone_2,
      email,
      city,
      street,
      house_number,
      note,
      id,
    ],
  );
  return result;
}

/**
 * Bulk-insert אברכים בטרנזקציה אחת. כל אברך מקבל גם תקופת פעילות פתוחה
 * (valid_from = `today`, valid_to = NULL) באותו try/catch — כך שאם
 * INSERT period נכשל זה נחשב fail של השורה ולא משאיר אברך בלי תקופה.
 *
 * - stopOnError=true: re-throw על השגיאה הראשונה (caller עושה rollback).
 * - stopOnError=false: אוסף שגיאות פר-שורה ועושה commit להצלחות.
 */
export async function bulkCreateInTransaction(rows, { stopOnError, today }) {
  if (!today) {
    throw new Error("avreichRepo.bulkCreateInTransaction: 'today' is required");
  }
  const conn = await db.getConnection();
  const insertedIds = [];
  const failed = [];
  try {
    await conn.beginTransaction();

    for (let i = 0; i < rows.length; i += 1) {
      const row = rows[i] ?? {};
      try {
        const [result] = await conn.query(
          `INSERT INTO avreichim (personal_code, first_name, last_name, id_number, phone, phone_2, email, city, street, house_number, note)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            row.personal_code ?? null,
            row.first_name ?? null,
            row.last_name ?? null,
            row.id_number ?? null,
            row.phone ?? null,
            row.phone_2 ?? null,
            row.email ?? null,
            row.city ?? null,
            row.street ?? null,
            row.house_number ?? null,
            row.note ?? null,
          ],
        );
        const newId = result.insertId;

        await conn.query(
          `INSERT INTO avreich_active_periods (avreich_id, valid_from)
           VALUES (?, ?)`,
          [newId, today],
        );

        insertedIds.push(newId);
      } catch (err) {
        if (stopOnError) {
          err.rowIndex = i;
          throw err;
        }
        failed.push({ row: i, mysqlError: err });
      }
    }

    await conn.commit();
    return { insertedIds, failed };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

// ────────────────────────────────────────────────────────────────
// Active periods — write
// ────────────────────────────────────────────────────────────────

/** INSERT תקופה חדשה (עם connection אופציונלי לטרנזקציה). */
export async function insertActivePeriod(avreichId, validFrom, conn = db) {
  const [result] = await conn.query(
    `INSERT INTO avreich_active_periods (avreich_id, valid_from)
     VALUES (?, ?)`,
    [avreichId, validFrom],
  );
  return result.insertId;
}

/**
 * סגירת תקופה לפי id (UPDATE valid_to + deactivated_by). חובה connection (טרנזקציה).
 * ה-service אחראי ל-pre-check (`findCurrentPeriod`) — כאן לא דורשים `valid_to IS NULL`
 * כדי לאפשר עדכון של תאריך השבתה עתידי במידת הצורך.
 */
export async function closePeriodInTransaction(conn, periodId, validTo, deactivatedBy) {
  const [result] = await conn.query(
    `UPDATE avreich_active_periods
     SET valid_to = ?, deactivated_by = ?
     WHERE id = ?`,
    [validTo, deactivatedBy ?? null, periodId],
  );
  return result.affectedRows;
}

/**
 * מחיקת תקופה **עתידית פתוחה** (`valid_from > today AND valid_to IS NULL`) — "ביטול
 * הפעלה עתידית". תקופה עתידית מעולם לא התחילה, ולכן מחיקתה בטוחה (אין היסטוריה לאבד).
 * מחזיר affectedRows (0 אם אין תקופה כזו).
 */
export async function deleteFuturePeriod(avreichId, today) {
  const [result] = await db.query(
    `DELETE FROM avreich_active_periods
     WHERE avreich_id = ? AND valid_to IS NULL AND valid_from > ?`,
    [avreichId, today],
  );
  return result.affectedRows;
}

/**
 * פתיחה מחדש של תקופה — "ביטול השבתה". מאפס `valid_to` ו-`deactivated_by`.
 * ה-service אחראי לוודא שזו אכן התקופה הנוכחית עם `valid_to` קבוע (לא פתוחה),
 * כדי לא ליצור שתי תקופות פתוחות חופפות.
 */
export async function reopenPeriodInTransaction(conn, periodId) {
  const [result] = await conn.query(
    `UPDATE avreich_active_periods
     SET valid_to = NULL, deactivated_by = NULL
     WHERE id = ?`,
    [periodId],
  );
  return result.affectedRows;
}
