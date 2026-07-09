import * as avreichRepo from "../repositories/avreich.repository.js";
import * as sederService from "./seder.service.js";
import db from "../config/database.js";
import { AppError } from "../utils/AppError.js";
import { mapDbError, rethrowAsAppError } from "../utils/dbError.mapper.js";
import { addDaysIso, todayInIsrael } from "../utils/time.js";

const MAX_BULK_ROWS = 2000;

const REQUIRED_FIELDS = ["first_name", "last_name", "id_number"];

// ────────────────────────────────────────────────────────────────
// Helpers
// ────────────────────────────────────────────────────────────────

function emptyToNull(value) {
  if (value == null) return null;
  const str = String(value).trim();
  return str === "" ? null : str;
}

/**
 * אכיפת פורמט תאריך "YYYY-MM-DD" קפדני. דוחה ISO datetime, Date object, וטקסט אחר.
 * מונע coercion שובב של JS שעלול לפצל בין dev/prod.
 */
function parseIsoDate(value, fieldName) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new AppError({
      statusCode: 400,
      code: "VALIDATION_ERROR",
      message: "פורמט תאריך לא תקין",
      fields: { [fieldName]: 'חייב להיות "YYYY-MM-DD"' },
    });
  }
  return value;
}

function generatePersonalCodes(normalized, existingCodes) {
  const usedInBatch = new Set(
    normalized.map((r) => r.personal_code).filter(Boolean),
  );
  const taken = new Set([...existingCodes, ...usedInBatch]);
  const available = [];
  for (let i = 10; i <= 99; i++) {
    const code = String(i);
    if (!taken.has(code)) available.push(code);
  }
  for (let i = available.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [available[i], available[j]] = [available[j], available[i]];
  }
  let nextIdx = 0;
  for (const row of normalized) {
    if (!row.personal_code) {
      if (nextIdx >= available.length) {
        throw new AppError({
          statusCode: 400,
          code: "NO_AVAILABLE_CODES",
          message: "אין מספיק קודים אישיים פנויים בני שתי ספרות לייצור אוטומטי",
        });
      }
      row.personal_code = available[nextIdx++];
    }
  }
}

// ────────────────────────────────────────────────────────────────
// Cross-domain assertions (exported for seder/attendance/bonus services)
// ────────────────────────────────────────────────────────────────

/**
 * דורש שהאברך פעיל **היום** (קיימת תקופה שמכילה את todayInIsrael()).
 * משמש לעריכת פרטי אברך, שיוך חדש לסדר, ובונוס one_time.
 *
 * זורק:
 *  - 404 AVREICH_NOT_FOUND — אם האברך לא קיים
 *  - 409 AVREICH_INACTIVE — אם לא פעיל היום
 */
export async function assertAvreichActive(avreichId) {
  const today = todayInIsrael();
  const avreich = await avreichRepo.findById(avreichId, today);
  if (!avreich) {
    throw new AppError({
      statusCode: 404,
      code: "AVREICH_NOT_FOUND",
      message: "אברך לא נמצא",
      fields: { avreich_id: "לא נמצא רשומה מתאימה" },
    });
  }
  if (!avreich.is_active) {
    throw new AppError({
      statusCode: 409,
      code: "AVREICH_INACTIVE",
      message: "האברך אינו פעיל",
      fields: { avreich_id: "אברך לא פעיל — ניתן להפעיל מחדש מדף האברך" },
    });
  }
}

/**
 * דורש שהאברך היה פעיל בתאריך נתון (קיימת תקופה שמכילה את `date`).
 * משמש לדיווח נוכחות/אונס/בונוס יומי בתאריך ספציפי (גם רטרואקטיבי).
 *
 * זורק:
 *  - 404 AVREICH_NOT_FOUND — אם האברך לא קיים
 *  - 409 AVREICH_INACTIVE_FOR_DATE — אם אין תקופה שמכילה את התאריך
 */
export async function assertActiveOnDate(avreichId, date) {
  const exists = await avreichRepo.findPeriodContainingDate(avreichId, date);
  if (!exists) {
    // סגירת מקרה "אברך לא קיים בכלל" — בדיקה זולה
    const today = todayInIsrael();
    const avreich = await avreichRepo.findById(avreichId, today);
    if (!avreich) {
      throw new AppError({
        statusCode: 404,
        code: "AVREICH_NOT_FOUND",
        message: "אברך לא נמצא",
        fields: { avreich_id: "לא נמצא רשומה מתאימה" },
      });
    }
    throw new AppError({
      statusCode: 409,
      code: "AVREICH_INACTIVE_FOR_DATE",
      message: "האברך לא היה פעיל בתאריך הזה",
      fields: { avreich_id: "האברך לא היה פעיל בתאריך הזה" },
      details: { date },
    });
  }
}

/**
 * דורש שתקופת פעילות כלשהי של האברך תחפוף את הטווח [from, to] (לפחות יום אחד).
 * משמש לבונוסים שבועיים/חודשיים — מותר לדווח אם היה פעיל **חלק** מהתקופה.
 *
 * זורק:
 *  - 409 AVREICH_INACTIVE_FOR_PERIOD — אם אין חפיפה
 */
export async function assertActiveForPeriod(avreichId, from, to) {
  const overlaps = await avreichRepo.periodOverlapsRange(avreichId, from, to);
  if (!overlaps) {
    throw new AppError({
      statusCode: 409,
      code: "AVREICH_INACTIVE_FOR_PERIOD",
      message: "האברך לא היה פעיל בתקופה הזו",
      fields: { avreich_id: "האברך לא היה פעיל בתקופה הזו" },
      details: { from, to },
    });
  }
}

// ────────────────────────────────────────────────────────────────
// CRUD
// ────────────────────────────────────────────────────────────────

export async function list({ includeInactive = false } = {}) {
  try {
    return await avreichRepo.findAll({
      includeInactive,
      today: todayInIsrael(),
    });
  } catch (error) {
    rethrowAsAppError(error);
  }
}

/**
 * אברך בודד מועשר ב-`active_periods` (היסטוריית תקופות פעילות).
 * מחזיר גם אברך לא פעיל היום — לתמיכה בדף קריאה-בלבד מה-client.
 */
export async function getById(id) {
  try {
    const today = todayInIsrael();
    const row = await avreichRepo.findById(id, today);
    if (!row) {
      throw new AppError({
        statusCode: 404,
        code: "AVREICH_NOT_FOUND",
        message: "אברך לא נמצא",
        fields: { id: "לא נמצא רשומה מתאימה" },
      });
    }
    const active_periods = await avreichRepo.findPeriods(id);
    return { ...row, active_periods };
  } catch (error) {
    rethrowAsAppError(error);
  }
}

/**
 * INSERT אברך חדש בטרנזקציה — אברך + תקופת פעילות פתוחה (valid_from = todayInIsrael()).
 * תאימות: שם הפונקציה והתשובה זהים לקודם (לא שובר caller).
 */
export async function create(payload) {
  const today = todayInIsrael();
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const result = await avreichRepo.create(payload, conn);
    await avreichRepo.insertActivePeriod(result.insertId, today, conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    rethrowAsAppError(err);
  } finally {
    conn.release();
  }
}

export async function update(id, payload) {
  try {
    await assertAvreichActive(id);
    await avreichRepo.updateById(id, payload);
    return await getById(id);
  } catch (error) {
    rethrowAsAppError(error);
  }
}

// ────────────────────────────────────────────────────────────────
// Deactivate / Reactivate
// ────────────────────────────────────────────────────────────────

/**
 * השבתה רכה.
 *  1. ולידציה: אברך קיים, יש תקופה שמכילה את היום.
 *  2. אם `deactivated_at < today` → ספירת קונפליקטים (sessions/ones/bonuses אחרי).
 *  3. ולידציה: `deactivated_at >= currentPeriod.valid_from` (אחרת valid_to < valid_from).
 *  4. טרנזקציה (סדר קריטי):
 *     a. seder.service.closeAndPurgeAssignmentsForAvreich (DELETE futures FIRST, then CLOSE active)
 *     b. avreichRepo.closePeriodInTransaction
 */
export async function deactivate(id, { deactivated_at } = {}, userId) {
  try {
    const today = todayInIsrael();
    const date = deactivated_at != null
      ? parseIsoDate(deactivated_at, "deactivated_at")
      : today;

    const avreich = await avreichRepo.findById(id, today);
    if (!avreich) {
      throw new AppError({
        statusCode: 404,
        code: "AVREICH_NOT_FOUND",
        message: "אברך לא נמצא",
        fields: { id: "לא נמצא רשומה מתאימה" },
      });
    }

    const currentPeriod = await avreichRepo.findCurrentPeriod(id, today);
    if (!currentPeriod) {
      throw new AppError({
        statusCode: 409,
        code: "AVREICH_ALREADY_INACTIVE",
        message: "האברך כבר לא פעיל",
      });
    }

    // ולידציה: deactivated_at לא יכול להיות לפני התחלת התקופה הנוכחית
    const periodFrom = typeof currentPeriod.valid_from === "string"
      ? currentPeriod.valid_from.slice(0, 10)
      : currentPeriod.valid_from;
    if (date < periodFrom) {
      throw new AppError({
        statusCode: 400,
        code: "VALIDATION_ERROR",
        message: "תאריך ההשבתה לפני תחילת תקופת הפעילות",
        fields: { deactivated_at: `חייב להיות ב-${periodFrom} ואילך` },
        details: { period_valid_from: periodFrom },
      });
    }

    // קונפליקטים: רק אם תאריך ההשבתה בעבר — דיווחים מאוחרים יחסמו
    if (date < today) {
      const conflicts = await avreichRepo.countConflictsAfterDate(id, date);
      const hasConflict =
        conflicts.sessions > 0 ||
        conflicts.ones > 0 ||
        conflicts.bonuses.daily > 0 ||
        conflicts.bonuses.weekly > 0 ||
        conflicts.bonuses.monthly > 0 ||
        conflicts.bonuses.one_time > 0;
      if (hasConflict) {
        throw new AppError({
          statusCode: 409,
          code: "DEACTIVATION_DATE_CONFLICT",
          message: "קיימים דיווחים לאחר תאריך ההשבתה — לא ניתן להשבית בתאריך זה",
          details: conflicts,
        });
      }
    }

    // טרנזקציה — סדר פעולות קריטי (ראה הערה בראש הפונקציה)
    const conn = await db.getConnection();
    let summary;
    try {
      await conn.beginTransaction();

      summary = await sederService.closeAndPurgeAssignmentsForAvreich(
        conn,
        id,
        date,
      );

      await avreichRepo.closePeriodInTransaction(
        conn,
        currentPeriod.id,
        date,
        userId,
      );

      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }

    return {
      deactivated_at: date,
      closed_assignments: summary.closed,
      deleted_future_assignments: summary.deleted_future,
    };
  } catch (error) {
    rethrowAsAppError(error);
  }
}

/**
 * הפעלה מחדש.
 *  1. ולידציה: אברך קיים, אין תקופה שמכילה את היום.
 *  2. ולידציה: `valid_from > MAX(valid_to)` של תקופות סגורות (אחרת REACTIVATE_DATE_OVERLAP).
 *  3. INSERT תקופה חדשה.
 *
 * שיוכים לסדרים — לא משוחזרים אוטומטית. המנהל משתמש ב-POST /api/sedarim/:id/avreichim/:avreichId/reactivate.
 */
export async function reactivate(id, { valid_from } = {}) {
  try {
    const today = todayInIsrael();
    const date = valid_from != null
      ? parseIsoDate(valid_from, "valid_from")
      : today;

    const avreich = await avreichRepo.findById(id, today);
    if (!avreich) {
      throw new AppError({
        statusCode: 404,
        code: "AVREICH_NOT_FOUND",
        message: "אברך לא נמצא",
        fields: { id: "לא נמצא רשומה מתאימה" },
      });
    }

    const currentPeriod = await avreichRepo.findCurrentPeriod(id, today);
    if (currentPeriod) {
      throw new AppError({
        statusCode: 409,
        code: "AVREICH_NOT_INACTIVE",
        message: "האברך כבר פעיל",
      });
    }

    // בדיקת חפיפה: התקופה החדשה `[date, NULL]` לא יכולה לחפוף לתקופה קיימת
    // (כולל תקופה עתידית מתוזמנת). פותח את עצמו מ-validFrom ובודק `valid_to IS NULL OR valid_to >= validFrom`.
    const overlap = await avreichRepo.findPeriodOverlappingWithOpenFrom(id, date);
    if (overlap) {
      const overlapValidTo = overlap.valid_to == null
        ? null
        : (typeof overlap.valid_to === "string"
          ? overlap.valid_to.slice(0, 10)
          : overlap.valid_to);
      // earliest_allowed: יום אחרי valid_to הסגור, או null אם התקופה החופפת פתוחה
      const earliestAllowed = overlapValidTo
        ? addDaysIso(overlapValidTo, 1)
        : null;
      throw new AppError({
        statusCode: 409,
        code: "REACTIVATE_DATE_OVERLAP",
        message: overlapValidTo
          ? "תאריך ההפעלה חופף לתקופה קיימת — בחר תאריך מאוחר יותר"
          : "האברך כבר משויך לתקופה פתוחה אחרת",
        fields: { valid_from: "התאריך חופף לתקופה קיימת" },
        details: {
          last_valid_to: overlapValidTo,
          earliest_allowed: earliestAllowed,
        },
      });
    }

    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();
      await avreichRepo.insertActivePeriod(id, date, conn);
      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }

    return { valid_from: date };
  } catch (error) {
    rethrowAsAppError(error);
  }
}

/**
 * ביטול השבתה — פותח מחדש את התקופה הנוכחית (`valid_to=NULL`, `deactivated_by=NULL`).
 * תקף רק על המצב ה"כתום": אברך פעיל היום (inclusive) שיש לו תקופה נוכחית עם `valid_to`
 * קבוע (השבתה מתוזמנת/היום). אם התקופה פתוחה — אין מה לבטל; אם כבר לא-פעיל — להשתמש ב-reactivate.
 *
 * הערה: שיוכי הסדרים שנסגרו בהשבתה **אינם** משוחזרים אוטומטית (כמו ב-reactivate);
 * המנהל מעדכן ידנית בדף הסדר.
 */
export async function cancelDeactivation(id) {
  try {
    const today = todayInIsrael();

    const avreich = await avreichRepo.findById(id, today);
    if (!avreich) {
      throw new AppError({
        statusCode: 404,
        code: "AVREICH_NOT_FOUND",
        message: "אברך לא נמצא",
        fields: { id: "לא נמצא רשומה מתאימה" },
      });
    }

    const period = await avreichRepo.findPeriodRowContainingDate(id, today);
    // אין תקופה שמכילה את היום → האברך כבר לא-פעיל (אין השבתה מתוזמנת לבטל)
    // תקופה פתוחה (valid_to IS NULL) → אין השבתה מתוזמנת
    if (!period || period.valid_to == null) {
      throw new AppError({
        statusCode: 409,
        code: "NO_SCHEDULED_DEACTIVATION",
        message: "אין השבתה מתוזמנת לביטול",
      });
    }

    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();
      await avreichRepo.reopenPeriodInTransaction(conn, period.id);
      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }

    const validFrom = typeof period.valid_from === "string"
      ? period.valid_from.slice(0, 10)
      : period.valid_from;
    return { valid_from: validFrom };
  } catch (error) {
    rethrowAsAppError(error);
  }
}

/**
 * ביטול הפעלה עתידית — מוחק תקופה עתידית פתוחה (`valid_from > today`, `valid_to IS NULL`)
 * שנוצרה ב-reactivate עם תאריך עתידי. תקף רק כשהאברך אינו פעיל היום ויש תקופה כזו;
 * אחרת `NO_FUTURE_ACTIVATION`. אין מה לשחזר — תקופה עתידית מעולם לא התחילה.
 * (לשינוי תאריך עתידי שגוי: ביטול ואז הפעלה מחדש מהתאריך הנכון.)
 */
export async function cancelActivation(id) {
  try {
    const today = todayInIsrael();
    const avreich = await avreichRepo.findById(id, today);
    if (!avreich) {
      throw new AppError({
        statusCode: 404,
        code: "AVREICH_NOT_FOUND",
        message: "אברך לא נמצא",
        fields: { id: "לא נמצא רשומה מתאימה" },
      });
    }

    const deleted = await avreichRepo.deleteFuturePeriod(id, today);
    if (deleted === 0) {
      throw new AppError({
        statusCode: 409,
        code: "NO_FUTURE_ACTIVATION",
        message: "אין הפעלה עתידית לביטול",
      });
    }

    return { canceled: true };
  } catch (error) {
    rethrowAsAppError(error);
  }
}

// ────────────────────────────────────────────────────────────────
// Bulk
// ────────────────────────────────────────────────────────────────

export async function bulkCreate(rows, onError = "abort") {
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new AppError({
      statusCode: 400,
      code: "EMPTY_IMPORT",
      message: "הרשימה ריקה",
    });
  }
  if (rows.length > MAX_BULK_ROWS) {
    throw new AppError({
      statusCode: 413,
      code: "TOO_MANY_ROWS",
      message: `מקסימום ${MAX_BULK_ROWS} שורות בייבוא אחד`,
    });
  }
  if (onError !== "abort" && onError !== "skip") {
    throw new AppError({
      statusCode: 400,
      code: "INVALID_ON_ERROR",
      message: 'on_error חייב להיות "abort" או "skip"',
    });
  }

  const stopOnError = onError === "abort";
  const normalized = rows.map((row) => {
    const r = row ?? {};
    return {
      personal_code: emptyToNull(r.personal_code),
      first_name: emptyToNull(r.first_name),
      last_name: emptyToNull(r.last_name),
      id_number: emptyToNull(r.id_number),
      phone: emptyToNull(r.phone),
      phone_2: emptyToNull(r.phone_2),
      email: emptyToNull(r.email),
      city: emptyToNull(r.city),
      street: emptyToNull(r.street),
      house_number: emptyToNull(r.house_number),
      note: emptyToNull(r.note),
    };
  });

  if (stopOnError) {
    for (let i = 0; i < normalized.length; i += 1) {
      const missing = REQUIRED_FIELDS.filter((f) => !normalized[i][f]);
      if (missing.length > 0) {
        throw new AppError({
          statusCode: 400,
          code: "VALIDATION_ERROR",
          message: `שורה ${i + 1}: חסרים שדות חובה`,
          fields: Object.fromEntries(missing.map((f) => [f, "שדה חובה"])),
          details: { row: i },
        });
      }
    }
  }

  const existingCodes = await avreichRepo.findAllPersonalCodes();
  generatePersonalCodes(normalized, existingCodes);

  const preValidationFailed = [];
  const rowsToInsert = [];
  const originalIndexes = [];
  if (!stopOnError) {
    normalized.forEach((row, i) => {
      const missing = REQUIRED_FIELDS.filter((f) => !row[f]);
      if (missing.length > 0) {
        preValidationFailed.push({
          row: i,
          error: `שדות חובה חסרים: ${missing.join(", ")}`,
        });
      } else {
        rowsToInsert.push(row);
        originalIndexes.push(i);
      }
    });
  } else {
    rowsToInsert.push(...normalized);
    originalIndexes.push(...normalized.map((_row, i) => i));
  }

  try {
    const { insertedIds, failed } = await avreichRepo.bulkCreateInTransaction(
      rowsToInsert,
      { stopOnError, today: todayInIsrael() },
    );
    const mappedFailed = failed.map((f) => ({
      row: originalIndexes[f.row],
      error: mapDbError(f.mysqlError)?.message ?? "שגיאה לא ידועה",
    }));
    return {
      inserted: insertedIds.length,
      failed: [...preValidationFailed, ...mappedFailed].sort(
        (a, b) => a.row - b.row,
      ),
    };
  } catch (err) {
    if (stopOnError && typeof err?.rowIndex === "number") {
      const mapped = mapDbError(err);
      if (mapped) {
        mapped.details = { ...(mapped.details ?? {}), row: err.rowIndex };
        throw mapped;
      }
    }
    rethrowAsAppError(err);
  }
}
