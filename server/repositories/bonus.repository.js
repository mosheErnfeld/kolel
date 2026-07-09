import db from "../config/database.js";

// ────────────────────────────────────────────────────────────────
// Lookup / catalog reads
// ────────────────────────────────────────────────────────────────

/** שורת bonus_type לפי code, רק אם active. משמש ב-reportBonus/removeBonus. */
export async function findBonusTypeByCode(code) {
  const [[row]] = await db.query(
    `SELECT id, code, name, description, frequency, scope, value_type,
            display_order, is_active
     FROM bonus_types
     WHERE code = ? AND is_active = 1`,
    [code],
  );
  return row ?? null;
}

/** האם בונוס משויך לסדר (שיוך פעיל ב-seder_bonus_types). */
export async function findSederBonusLink(sederId, bonusTypeId) {
  const [[row]] = await db.query(
    `SELECT id
     FROM seder_bonus_types
     WHERE seder_id = ? AND bonus_type_id = ? AND is_active = 1`,
    [sederId, bonusTypeId],
  );
  return row ?? null;
}

/**
 * בונוסים פעילים לסדר נתון (עמודות דינמיות ב-UI הנוכחות).
 * סינון אופציונלי לפי frequency.
 */
export async function findActiveBonusesForSeder(sederId, { frequency } = {}) {
  const params = [sederId];
  let where = "sbt.seder_id = ? AND sbt.is_active = 1 AND bt.is_active = 1";
  if (frequency) {
    where += " AND bt.frequency = ?";
    params.push(frequency);
  }
  const [rows] = await db.query(
    `SELECT bt.id, bt.code, bt.name, bt.frequency, bt.scope,
            bt.value_type, bt.display_order
     FROM seder_bonus_types sbt
     INNER JOIN bonus_types bt ON bt.id = sbt.bonus_type_id
     WHERE ${where}
     ORDER BY bt.display_order ASC, bt.name ASC`,
    params,
  );
  return rows;
}

/** אופציות פעילות עבור רשימת bonus_type ids (UI הנוכחות + ולידציית reportBonus). */
export async function findOptionsForBonusTypes(bonusTypeIds) {
  if (!bonusTypeIds.length) return [];
  const [rows] = await db.query(
    `SELECT bonus_type_id, value, label, display_order
     FROM bonus_type_options
     WHERE bonus_type_id IN (?) AND is_active = 1
     ORDER BY display_order ASC`,
    [bonusTypeIds],
  );
  return rows;
}

// ────────────────────────────────────────────────────────────────
// Reports
// ────────────────────────────────────────────────────────────────

/**
 * דיווחים יומיים לרשימת אברכים בתאריך נתון. מסונן ל-frequency='daily' בלבד
 * (לטובת GET /api/attendance). מחזיר seder_id ו-scope כדי לאפשר סינון per_seder ב-attendance.service.
 */
export async function findDailyReportsForAvreichim(date, avreichIds) {
  if (!avreichIds.length) return [];
  const [rows] = await db.query(
    `SELECT r.avreich_id, r.session_id, r.seder_id, r.value,
            bt.code AS bonus_code, bt.scope
     FROM avreich_bonus_reports r
     INNER JOIN bonus_types bt ON bt.id = r.bonus_type_id
     WHERE r.report_date = ? AND r.avreich_id IN (?) AND bt.frequency = 'daily'`,
    [date, avreichIds],
  );
  return rows;
}

/**
 * דיווחים יומיים (frequency='daily') לקבוצת אברכים בטווח תאריכים, עם סינון לפי scope:
 *  - per_seder: דיווחים של הסדר הספציפי בלבד.
 *  - per_avreich: cross-seder (כל הדיווחים של האברכים, ללא קשר לסדר).
 * משמש את `GET /api/attendance/summary` להצגת בונוסים יומיים בטבלה שבועית/חודשית.
 */
export async function findDailyReportsInRange(sederId, from, to, avreichIds) {
  if (!avreichIds.length) return [];
  const [rows] = await db.query(
    `SELECT r.avreich_id, r.report_date, r.value, r.seder_id,
            bt.code AS bonus_code, bt.scope
     FROM avreich_bonus_reports r
     INNER JOIN bonus_types bt ON bt.id = r.bonus_type_id
     WHERE bt.frequency = 'daily'
       AND bt.is_active = 1
       AND r.avreich_id IN (?)
       AND r.report_date BETWEEN ? AND ?
       AND ((bt.scope = 'per_seder' AND r.seder_id = ?) OR bt.scope = 'per_avreich')`,
    [avreichIds, from, to, sederId],
  );
  return rows;
}

/**
 * דיווחים שבועיים (frequency='weekly') לקבוצת אברכים, עבור רשימת periods מפורשת.
 * periods הוא מערך של { year, month, week } (מחושב בשירות לפי החמישי-עוגן של כל יום בטווח).
 * סינון לפי scope זהה ל-findDailyReportsInRange.
 */
export async function findWeeklyReportsForPeriods(sederId, avreichIds, periods) {
  if (!avreichIds.length || !periods.length) return [];
  const periodConditions = periods
    .map(() => "(r.period_year = ? AND r.period_month = ? AND r.period_week = ?)")
    .join(" OR ");
  const periodParams = periods.flatMap((p) => [p.year, p.month, p.week]);
  const [rows] = await db.query(
    `SELECT r.avreich_id, r.value, r.seder_id,
            r.period_year, r.period_month, r.period_week,
            bt.code AS bonus_code, bt.scope
     FROM avreich_bonus_reports r
     INNER JOIN bonus_types bt ON bt.id = r.bonus_type_id
     WHERE bt.frequency = 'weekly'
       AND bt.is_active = 1
       AND r.avreich_id IN (?)
       AND (${periodConditions})
       AND ((bt.scope = 'per_seder' AND r.seder_id = ?) OR bt.scope = 'per_avreich')`,
    [avreichIds, ...periodParams, sederId],
  );
  return rows;
}

/**
 * דיווחים חודשיים (frequency='monthly') לקבוצת אברכים, עבור רשימת חודשים מפורשת.
 * periods הוא מערך של { year, month }. סינון לפי scope זהה ל-findDailyReportsInRange.
 */
export async function findMonthlyReportsForPeriods(sederId, avreichIds, periods) {
  if (!avreichIds.length || !periods.length) return [];
  const periodConditions = periods
    .map(() => "(r.period_year = ? AND r.period_month = ?)")
    .join(" OR ");
  const periodParams = periods.flatMap((p) => [p.year, p.month]);
  const [rows] = await db.query(
    `SELECT r.avreich_id, r.value, r.seder_id,
            r.period_year, r.period_month,
            bt.code AS bonus_code, bt.scope
     FROM avreich_bonus_reports r
     INNER JOIN bonus_types bt ON bt.id = r.bonus_type_id
     WHERE bt.frequency = 'monthly'
       AND bt.is_active = 1
       AND r.avreich_id IN (?)
       AND (${periodConditions})
       AND ((bt.scope = 'per_seder' AND r.seder_id = ?) OR bt.scope = 'per_avreich')`,
    [avreichIds, ...periodParams, sederId],
  );
  return rows;
}

/**
 * Upsert דיווח: INSERT עם ON DUPLICATE KEY UPDATE על ה-UNIQUE החדש
 * (avreich_id, bonus_type_id, seder_key, period_year, period_month, period_day, period_week).
 * seder_key = COALESCE(seder_id, 0) — מנוהל ב-DB כעמודה גזורה.
 */
export async function upsertReport({
  avreich_id,
  session_id = null,
  bonus_type_id,
  seder_id = null,
  report_date,
  period_year,
  period_month,
  period_day,
  period_week,
  value,
  updated_by,
}) {
  await db.query(
    `INSERT INTO avreich_bonus_reports
       (avreich_id, session_id, bonus_type_id, seder_id, report_date,
        period_year, period_month, period_day, period_week,
        value, updated_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       session_id  = VALUES(session_id),
       report_date = VALUES(report_date),
       value       = VALUES(value),
       updated_by  = VALUES(updated_by),
       updated_at  = CURRENT_TIMESTAMP`,
    [
      avreich_id,
      session_id ?? null,
      bonus_type_id,
      seder_id ?? null,
      report_date,
      period_year,
      period_month,
      period_day,
      period_week,
      value ?? null,
      updated_by ?? null,
    ],
  );
}

/**
 * מחיקת דיווח לפי המפתח העסקי המלא.
 * COALESCE(seder_id, 0) משווה לערך 0 ל-per_avreich (חסר seder_id).
 * מחזיר affectedRows.
 */
export async function deleteReportByKey({
  avreich_id,
  bonus_type_id,
  seder_id = null,
  period_year,
  period_month,
  period_day,
  period_week,
}) {
  const [result] = await db.query(
    `DELETE FROM avreich_bonus_reports
     WHERE avreich_id = ?
       AND bonus_type_id = ?
       AND COALESCE(seder_id, 0) = COALESCE(?, 0)
       AND period_year = ?
       AND period_month = ?
       AND period_day = ?
       AND period_week = ?`,
    [
      avreich_id,
      bonus_type_id,
      seder_id ?? null,
      period_year,
      period_month,
      period_day,
      period_week,
    ],
  );
  return result.affectedRows;
}

/** ספירת דיווחים לסוג בונוס. משמש להחלטות hard/soft delete + block frequency/scope change. */
export async function countReportsForBonusType(bonusTypeId) {
  const [[row]] = await db.query(
    `SELECT COUNT(*) AS cnt
     FROM avreich_bonus_reports
     WHERE bonus_type_id = ?`,
    [bonusTypeId],
  );
  return row.cnt;
}

// ────────────────────────────────────────────────────────────────
// Bonus types CRUD (admin)
// ────────────────────────────────────────────────────────────────

/**
 * כל סוגי הבונוסים (active + inactive), עם options ו-sedarim_ids מצורפים.
 * Aggregation ב-JS עם שאילתות נפרדות — קל לקריאה ויעיל לכמות הנתונים בפועל.
 */
export async function findAllBonusTypes() {
  const [types] = await db.query(
    `SELECT id, code, name, description, frequency, scope, value_type,
            display_order, is_active, created_at, updated_at, updated_by
     FROM bonus_types
     ORDER BY display_order ASC, name ASC`,
  );
  if (!types.length) return [];

  const ids = types.map((t) => t.id);

  const [options] = await db.query(
    `SELECT id, bonus_type_id, value, label, display_order, is_active
     FROM bonus_type_options
     WHERE bonus_type_id IN (?)
     ORDER BY display_order ASC, id ASC`,
    [ids],
  );

  const [links] = await db.query(
    `SELECT bonus_type_id, seder_id
     FROM seder_bonus_types
     WHERE bonus_type_id IN (?) AND is_active = 1`,
    [ids],
  );

  const optionsByType = new Map();
  for (const o of options) {
    if (!optionsByType.has(o.bonus_type_id)) optionsByType.set(o.bonus_type_id, []);
    optionsByType.get(o.bonus_type_id).push({
      id: o.id,
      value: o.value,
      label: o.label,
      display_order: o.display_order,
      is_active: !!o.is_active,
    });
  }

  const sederIdsByType = new Map();
  for (const l of links) {
    if (!sederIdsByType.has(l.bonus_type_id)) sederIdsByType.set(l.bonus_type_id, []);
    sederIdsByType.get(l.bonus_type_id).push(l.seder_id);
  }

  return types.map((t) => ({
    ...t,
    is_active: !!t.is_active,
    options: optionsByType.get(t.id) ?? [],
    sedarim_ids: sederIdsByType.get(t.id) ?? [],
  }));
}

/**
 * סוג בונוס בודד עם options + sedarim_ids + reports_count. מחזיר null אם לא קיים.
 * reports_count מצורף כדי לאפשר ל-UI להחליט על disabled fields / hard vs soft delete
 * בלי קריאה נוספת. נכלל רק כאן (לא ב-findAllBonusTypes — list לא צריך).
 */
export async function findBonusTypeById(id) {
  const [[type]] = await db.query(
    `SELECT id, code, name, description, frequency, scope, value_type,
            display_order, is_active, created_at, updated_at, updated_by
     FROM bonus_types
     WHERE id = ?`,
    [id],
  );
  if (!type) return null;

  const [options] = await db.query(
    `SELECT id, value, label, display_order, is_active
     FROM bonus_type_options
     WHERE bonus_type_id = ?
     ORDER BY display_order ASC, id ASC`,
    [id],
  );

  const [links] = await db.query(
    `SELECT seder_id
     FROM seder_bonus_types
     WHERE bonus_type_id = ? AND is_active = 1`,
    [id],
  );

  const [[countRow]] = await db.query(
    `SELECT COUNT(*) AS cnt
     FROM avreich_bonus_reports
     WHERE bonus_type_id = ?`,
    [id],
  );

  const [sedarimWithReportsRows] = await db.query(
    `SELECT DISTINCT seder_id
     FROM avreich_bonus_reports
     WHERE bonus_type_id = ? AND seder_id IS NOT NULL`,
    [id],
  );

  return {
    ...type,
    is_active: !!type.is_active,
    options: options.map((o) => ({
      id: o.id,
      value: o.value,
      label: o.label,
      display_order: o.display_order,
      is_active: !!o.is_active,
    })),
    sedarim_ids: links.map((l) => l.seder_id),
    reports_count: countRow.cnt,
    sedarim_with_reports: sedarimWithReportsRows.map((r) => r.seder_id),
  };
}

/**
 * יצירה אטומית של bonus_type + options + sedarim.
 * מקבל `externalConn` אופציונלי כדי לאפשר שיתוף טרנזקציה עם דומיינים אחרים
 * (למשל בונוס + reminder stream + schedule באותה טרנזקציה).
 * אם externalConn ניתן — לא נפתחת/נסגרת טרנזקציה כאן (אחריות הקורא).
 * מחזיר id חדש.
 */
export async function createBonusTypeWithRelations(
  {
    code,
    name,
    description,
    frequency,
    scope,
    value_type,
    display_order,
    is_active,
    options,
    sederIds,
    userId,
  },
  externalConn,
) {
  const conn = externalConn ?? (await db.getConnection());
  const ownsTransaction = !externalConn;
  try {
    if (ownsTransaction) await conn.beginTransaction();

    const [result] = await conn.query(
      `INSERT INTO bonus_types
         (code, name, description, frequency, scope, value_type,
          display_order, is_active, updated_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        code,
        name,
        description ?? null,
        frequency,
        scope,
        value_type,
        display_order ?? 100,
        is_active === false ? 0 : 1,
        userId ?? null,
      ],
    );
    const newId = result.insertId;

    if (options && options.length) {
      const values = options.map((o) => [
        newId,
        o.value,
        o.label,
        o.display_order ?? 0,
        o.is_active === false ? 0 : 1,
      ]);
      await conn.query(
        `INSERT INTO bonus_type_options
           (bonus_type_id, value, label, display_order, is_active)
         VALUES ?`,
        [values],
      );
    }

    if (sederIds && sederIds.length) {
      const values = sederIds.map((sid) => [sid, newId, 1, userId ?? null]);
      await conn.query(
        `INSERT INTO seder_bonus_types
           (seder_id, bonus_type_id, is_active, updated_by)
         VALUES ?`,
        [values],
      );
    }

    if (ownsTransaction) await conn.commit();
    return newId;
  } catch (err) {
    if (ownsTransaction) await conn.rollback();
    throw err;
  } finally {
    if (ownsTransaction) conn.release();
  }
}

/** UPDATE שדות בסיסיים של bonus_type. מחזיר affectedRows. */
export async function updateBonusType(id, fields, userId, conn = db) {
  const setParts = [];
  const params = [];

  const allowed = [
    "name",
    "description",
    "frequency",
    "scope",
    "value_type",
    "display_order",
    "is_active",
  ];
  for (const key of allowed) {
    if (fields[key] !== undefined) {
      setParts.push(`${key} = ?`);
      params.push(key === "is_active" ? (fields[key] ? 1 : 0) : fields[key]);
    }
  }

  if (!setParts.length) return 0;

  setParts.push("updated_by = ?");
  params.push(userId ?? null);

  params.push(id);
  const [result] = await conn.query(
    `UPDATE bonus_types SET ${setParts.join(", ")} WHERE id = ?`,
    params,
  );
  return result.affectedRows;
}

/**
 * מחיקה קשיחה של bonus_type. ה-FK CASCADE דואג למחיקת
 * bonus_type_options, seder_bonus_types ו-avreich_bonus_reports.
 * השירות חייב לוודא 0 דיווחים לפני קריאה.
 *
 * שים לב: FK של reminder_streams.bonus_type_id הוא RESTRICT — bonus.service
 * חייב למחוק stream דרך reminder.service.deleteStreamForBonus לפני קריאה זו.
 *
 * מקבל `conn` אופציונלי לשיתוף טרנזקציה (default = pool).
 */
export async function hardDeleteBonusType(id, conn = db) {
  const [result] = await conn.query(
    `DELETE FROM bonus_types WHERE id = ?`,
    [id],
  );
  return result.affectedRows;
}

/** סימון bonus_type כלא פעיל (משמר דיווחים היסטוריים). */
export async function softDeleteBonusType(id, userId) {
  const [result] = await db.query(
    `UPDATE bonus_types SET is_active = 0, updated_by = ? WHERE id = ?`,
    [userId ?? null, id],
  );
  return result.affectedRows;
}

/** SET-REPLACE לאופציות (DELETE + bulk INSERT) בתוך transaction. */
export async function replaceBonusOptions(bonusTypeId, options) {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    await conn.query(
      `DELETE FROM bonus_type_options WHERE bonus_type_id = ?`,
      [bonusTypeId],
    );

    if (options.length) {
      const values = options.map((o) => [
        bonusTypeId,
        o.value,
        o.label,
        o.display_order ?? 0,
        o.is_active === false ? 0 : 1,
      ]);
      await conn.query(
        `INSERT INTO bonus_type_options
           (bonus_type_id, value, label, display_order, is_active)
         VALUES ?`,
        [values],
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
 * SET-merge לשיוכי סדרים בתוך transaction.
 * סדר עם דיווחים קיימים לא יימחק — רק יסומן כ-is_active=0 (soft deactivate),
 * כדי לשמר את הדיווחים ההיסטוריים ולמנוע יתמות נתונים.
 * סדר ללא דיווחים שמוסר → DELETE רגיל.
 * סדר חדש → INSERT עם is_active=1.
 * סדר קיים שלא היה פעיל וחזר לרשימה → UPDATE is_active=1.
 */
export async function replaceBonusSedarim(bonusTypeId, sederIds, userId) {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const [existing] = await conn.query(
      `SELECT id, seder_id, is_active FROM seder_bonus_types WHERE bonus_type_id = ?`,
      [bonusTypeId],
    );

    const [reportsRows] = await conn.query(
      `SELECT DISTINCT seder_id FROM avreich_bonus_reports
       WHERE bonus_type_id = ? AND seder_id IS NOT NULL`,
      [bonusTypeId],
    );
    const sederIdsWithReports = new Set(reportsRows.map((r) => r.seder_id));

    const desiredSet = new Set(sederIds);
    const existingMap = new Map(existing.map((r) => [r.seder_id, r]));

    for (const row of existing) {
      const wanted = desiredSet.has(row.seder_id);
      if (wanted) {
        if (!row.is_active) {
          await conn.query(
            `UPDATE seder_bonus_types SET is_active = 1, updated_by = ? WHERE id = ?`,
            [userId ?? null, row.id],
          );
        }
      } else if (sederIdsWithReports.has(row.seder_id)) {
        if (row.is_active) {
          await conn.query(
            `UPDATE seder_bonus_types SET is_active = 0, updated_by = ? WHERE id = ?`,
            [userId ?? null, row.id],
          );
        }
      } else {
        await conn.query(`DELETE FROM seder_bonus_types WHERE id = ?`, [row.id]);
      }
    }

    for (const sid of sederIds) {
      if (!existingMap.has(sid)) {
        await conn.query(
          `INSERT INTO seder_bonus_types (seder_id, bonus_type_id, is_active, updated_by)
           VALUES (?, ?, 1, ?)`,
          [sid, bonusTypeId, userId ?? null],
        );
      }
    }

    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

/** מחזיר רק ids של בונוסים בסדר הקיים (display_order, name). משמש את לוגיקת ה-position. */
export async function findBonusTypeIdsOrdered() {
  const [rows] = await db.query(
    `SELECT id FROM bonus_types ORDER BY display_order ASC, name ASC`,
  );
  return rows.map((r) => r.id);
}

/**
 * רינדור מלא של display_order לכל הבונוסים לפי רשימה מסודרת מראש.
 * מקבל מערך של bonus_type_ids בסדר הרצוי, ומעדכן display_order = 0..n-1.
 * חייב לרוץ בתוך transaction (כי מספר UPDATEים).
 */
export async function renumberBonusTypeDisplayOrders(orderedIds) {
  if (!orderedIds.length) return;
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    for (let i = 0; i < orderedIds.length; i++) {
      await conn.query(
        `UPDATE bonus_types SET display_order = ? WHERE id = ?`,
        [i, orderedIds[i]],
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
