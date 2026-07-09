import * as reminderRepo from "../repositories/reminder.repository.js";
import { AppError } from "../utils/AppError.js";
import { rethrowAsAppError } from "../utils/dbError.mapper.js";
import { snapEffectiveFrom, todayInIsrael } from "../utils/time.js";

// ─── helpers (module-private) ────────────────────────────────────────────────

const VALID_PERIOD_TARGETS = new Set(["current", "previous"]);
const NOTE_MAX_LENGTH = 250;
const EFFECTIVE_FROM_RE = /^\d{4}-\d{2}-\d{2}$/;

function isInt(value) {
  return Number.isInteger(value);
}

function normalizeNote(note) {
  if (note === undefined || note === null) return null;
  const trimmed = String(note).trim();
  return trimmed === "" ? null : trimmed;
}

/**
 * האם ה-frequency של ה-stream מתפרש כיום-בשבוע (0-6) במקום יום-בחודש (1-31).
 * weekly bonuses → true; ones / monthly / null → false.
 */
function isWeeklyStreamFrequency(frequency) {
  return frequency === "weekly";
}

/**
 * ולידציות לשדות שורת לוח (effective_from / reminder_day / period_target / note).
 * - אם partial=true — בודק רק שדות שהוגדרו (PUT).
 * - `frequency` הוא ה-`bonus_frequency` של ה-stream:
 *     `'weekly'` → reminder_day מאומת 0-6 (קונבנציית JS, ראשון=0).
 *     אחר (ones, monthly, null) → reminder_day מאומת 1-31.
 *
 * `effective_from` הוא תאריך גולמי לפני snap — הולידציה רק שזהו פורמט חוקי;
 * ה-snap נעשה נפרד ב-`createScheduleEntry`.
 */
function validateScheduleFields(payload, { partial = false, frequency } = {}) {
  const fields = {};

  if (!partial || payload.effective_from !== undefined) {
    const raw = payload.effective_from;
    if (typeof raw !== "string" || !EFFECTIVE_FROM_RE.test(raw) || isNaN(new Date(`${raw}T00:00:00Z`).getTime())) {
      fields.effective_from = 'חייב להיות "YYYY-MM-DD"';
    }
  }

  if (!partial || payload.reminder_day !== undefined) {
    const d = Number(payload.reminder_day);
    if (isWeeklyStreamFrequency(frequency)) {
      if (!isInt(d) || d < 0 || d > 6) {
        fields.reminder_day = "יום הזכרה חייב להיות בין 0 (ראשון) ל-6 (שבת)";
      }
    } else if (!isInt(d) || d < 1 || d > 31) {
      fields.reminder_day = "יום הזכרה חייב להיות בין 1 ל-31";
    }
  }

  if (!partial || payload.period_target !== undefined) {
    if (!VALID_PERIOD_TARGETS.has(payload.period_target)) {
      fields.period_target = "ערך חייב להיות current או previous";
    }
  }

  if (payload.note !== undefined && payload.note !== null) {
    const trimmedLen = String(payload.note).trim().length;
    if (trimmedLen > NOTE_MAX_LENGTH) {
      fields.note = `מקסימום ${NOTE_MAX_LENGTH} תווים`;
    }
  }

  return fields;
}

/**
 * ולידציות ל-PUT /streams/:id (enabled).
 * אחרי refactor 6.x — `period_target` חי על schedule, לא על stream.
 */
function validateStreamFields(payload) {
  const fields = {};

  if (payload.enabled !== undefined && typeof payload.enabled !== "boolean") {
    fields.enabled = "ערך חייב להיות בוליאני";
  }

  return fields;
}

function throwIfInvalid(fields) {
  if (Object.keys(fields).length > 0) {
    throw new AppError({
      statusCode: 400,
      code: "VALIDATION_ERROR",
      message: "ערכים לא תקינים",
      fields,
    });
  }
}

async function assertStreamExists(id, conn) {
  const stream = await reminderRepo.findStreamById(id, conn);
  if (!stream) {
    throw new AppError({
      statusCode: 404,
      code: "REMINDER_STREAM_NOT_FOUND",
      message: "זרם תזכורת לא נמצא",
    });
  }
  return stream;
}

async function assertScheduleEntryExists(streamId, scheduleId, conn) {
  const entry = await reminderRepo.findScheduleEntryById(scheduleId, conn);
  if (!entry || entry.stream_id !== Number(streamId)) {
    throw new AppError({
      statusCode: 404,
      code: "REMINDER_SCHEDULE_NOT_FOUND",
      message: "שורת לוח לא נמצאה",
    });
  }
  return entry;
}

function getReminderDayDefault(frequency) {
  return frequency === "weekly" ? 4 : 25;
}

/**
 * ממיר row של reminder_schedule לתגובת API.
 */
function shapeScheduleEntry(row) {
  if (!row) return null;
  const fullName =
    [row.updated_by_first_name, row.updated_by_last_name]
      .filter(Boolean)
      .join(" ") || null;
  return {
    id: row.id,
    stream_id: row.stream_id,
    effective_from: row.effective_from,
    reminder_day: row.reminder_day,
    period_target: row.period_target,
    note: row.note ?? null,
    updated_by: row.updated_by ?? null,
    updated_by_name: fullName,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

/**
 * ממיר row של reminder_streams (כפי שמוחזר מה-repo עם JOIN ל-bonus_types)
 * לתגובת API: bonus יוצא כאובייקט; effective_schedule נטען בנפרד.
 *
 * אחרי refactor 6.x — אין יותר `period_target` ברמת ה-stream; הוא חי על
 * `effective_schedule.period_target`.
 */
function shapeStreamRow(row) {
  return {
    id: row.id,
    stream_kind: row.stream_kind,
    bonus_type_id: row.bonus_type_id ?? null,
    bonus: row.bonus_type_id
      ? {
          id: row.bonus_type_id,
          code: row.bonus_code,
          name: row.bonus_name,
          frequency: row.bonus_frequency,
          scope: row.bonus_scope,
        }
      : null,
    enabled: !!row.enabled,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

/**
 * שליפה ועיטור של effective_schedule עבור stream נתון.
 * `today` מחושב פה (תמיד `todayInIsrael()`) — אין חשיפה ל-MySQL `time_zone`
 * ולא ל-process TZ.
 */
async function loadEffectiveSchedule(streamId, conn) {
  const row = await reminderRepo.findEffectiveScheduleByStream(
    streamId,
    todayInIsrael(),
    conn,
  );
  if (!row) return null;
  return {
    id: row.id,
    effective_from: row.effective_from,
    reminder_day: row.reminder_day,
    period_target: row.period_target,
    note: row.note ?? null,
    is_effective: true,
  };
}

async function enrichStreamWithEffective(rawRow, conn) {
  const shaped = shapeStreamRow(rawRow);
  shaped.effective_schedule = await loadEffectiveSchedule(rawRow.id, conn);
  return shaped;
}

// ─── public API: streams listing/update ──────────────────────────────────────

export async function listStreams() {
  try {
    const rows = await reminderRepo.findAllStreams();
    const enriched = await Promise.all(
      rows.map((row) => enrichStreamWithEffective(row)),
    );
    return enriched;
  } catch (error) {
    rethrowAsAppError(error);
  }
}

export async function updateStream(id, payload) {
  try {
    if (payload.enabled === undefined) {
      throw new AppError({
        statusCode: 400,
        code: "VALIDATION_ERROR",
        message: "יש לציין enabled",
      });
    }

    const fields = validateStreamFields(payload);
    throwIfInvalid(fields);

    await assertStreamExists(id);
    await reminderRepo.updateStream(id, { enabled: payload.enabled });

    const updated = await reminderRepo.findStreamById(id);
    return await enrichStreamWithEffective(updated);
  } catch (error) {
    rethrowAsAppError(error);
  }
}

// ─── public API: schedule rows CRUD ──────────────────────────────────────────

export async function listSchedule(streamId) {
  try {
    await assertStreamExists(streamId);
    const rows = await reminderRepo.findScheduleByStreamId(streamId);
    const shaped = rows.map(shapeScheduleEntry);

    // סימון השורה האפקטיבית (אם יש)
    const effective = await loadEffectiveSchedule(streamId);
    if (effective) {
      const target = shaped.find((r) => r.id === effective.id);
      if (target) target.is_effective = true;
    }
    for (const row of shaped) {
      if (row.is_effective !== true) row.is_effective = false;
    }

    return { stream_id: Number(streamId), schedule: shaped };
  } catch (error) {
    rethrowAsAppError(error);
  }
}

export async function createScheduleEntry(streamId, payload, userId) {
  try {
    const stream = await assertStreamExists(streamId);

    // (1) ולידציה של ה-payload הגולמי — קודם כל הפורמט של effective_from.
    const fields = validateScheduleFields(payload, {
      frequency: stream.bonus_frequency,
    });
    throwIfInvalid(fields);

    // (2) snap לפי frequency — שירת לקבל גם תאריך לא-מנורמל (למשל ל-weekly:
    //     כל תאריך בשבוע יומר ל-ראשון של אותו שבוע).
    const effectiveFrom = snapEffectiveFrom(
      payload.effective_from,
      stream.bonus_frequency,
    );

    const id = await reminderRepo.insertScheduleEntry({
      stream_id: Number(streamId),
      effective_from: effectiveFrom,
      reminder_day: Number(payload.reminder_day),
      period_target: payload.period_target,
      note: normalizeNote(payload.note),
      updated_by: userId ?? null,
    });

    const row = await reminderRepo.findScheduleEntryById(id);
    return shapeScheduleEntry(row);
  } catch (error) {
    rethrowAsAppError(error);
  }
}

export async function updateScheduleEntry(
  streamId,
  scheduleId,
  payload,
  userId,
) {
  try {
    const stream = await assertStreamExists(streamId);
    await assertScheduleEntryExists(streamId, scheduleId);

    // effective_from הוא זהות השורה — לא ניתן לשינוי. נשלף מתוך payload כדי
    // למנוע עדכון לא מכוון (אותו דפוס שהיה ל-year/month).
    const { effective_from: _ignored, ...editable } = payload ?? {};

    if (
      editable.reminder_day === undefined &&
      editable.note === undefined &&
      editable.period_target === undefined
    ) {
      throw new AppError({
        statusCode: 400,
        code: "VALIDATION_ERROR",
        message: "יש לציין reminder_day, note או period_target",
      });
    }

    const fields = validateScheduleFields(editable, {
      partial: true,
      frequency: stream.bonus_frequency,
    });
    throwIfInvalid(fields);

    await reminderRepo.updateScheduleEntry(scheduleId, {
      reminder_day:
        editable.reminder_day !== undefined
          ? Number(editable.reminder_day)
          : undefined,
      note:
        editable.note !== undefined ? normalizeNote(editable.note) : undefined,
      period_target:
        editable.period_target !== undefined ? editable.period_target : undefined,
      updated_by: userId ?? null,
    });

    const row = await reminderRepo.findScheduleEntryById(scheduleId);
    return shapeScheduleEntry(row);
  } catch (error) {
    rethrowAsAppError(error);
  }
}

export async function deleteScheduleEntry(streamId, scheduleId) {
  try {
    await assertStreamExists(streamId);
    await assertScheduleEntryExists(streamId, scheduleId);
    await reminderRepo.deleteScheduleEntry(scheduleId);
  } catch (error) {
    rethrowAsAppError(error);
  }
}

// ─── public API: cross-domain helpers (called by bonus.service) ─────────────

/**
 * החזר reminder data לבונוס נתון (או null אם אין stream / לא רלוונטי).
 * נקרא מ-bonus.service.getBonusType.
 *
 * אחרי refactor 6.x — `period_target` כבר לא חי על ה-reminder עצמו; הוא
 * חי על `effective_schedule.period_target`.
 */
export async function getStreamForBonus(bonusTypeId, conn) {
  try {
    const stream = await reminderRepo.findStreamByBonusTypeId(
      bonusTypeId,
      conn,
    );
    if (!stream) return null;
    const effective = await loadEffectiveSchedule(stream.id, conn);
    return {
      stream_id: stream.id,
      enabled: !!stream.enabled,
      effective_schedule: effective,
    };
  } catch (error) {
    rethrowAsAppError(error);
  }
}

/**
 * יצירת stream + שורת לוח דיפולטית לבונוס חדש שבועי/חודשי.
 * חייב לרוץ בתוך טרנזקציה של bonus.service (conn חובה).
 *
 * אם frequency אינו weekly/monthly — no-op בשקט (השדות מהפיילוד מתעלמים).
 *
 * `effective_from` מחושב מ-`todayInIsrael()` ו-snap ל-frequency:
 *   weekly  → ראשון של השבוע הנוכחי.
 *   monthly → 1 לחודש הנוכחי.
 */
export async function createDefaultStreamForBonus(
  bonusTypeId,
  frequency,
  options,
  conn,
) {
  if (frequency !== "weekly" && frequency !== "monthly") {
    return null;
  }

  const enabled = options?.reminder_enabled ?? true;
  const periodTarget = options?.reminder_period_target ?? "current";
  const reminderDay =
    options?.reminder_day !== undefined && options?.reminder_day !== null
      ? Number(options.reminder_day)
      : getReminderDayDefault(frequency);

  // ולידציה בסיסית גם פה (defense-in-depth — קליינט אמור לעצור קודם).
  // ל-weekly הטווח הוא 0-6 (יום-בשבוע); לחודשי 1-31.
  const fields = {};
  if (isWeeklyStreamFrequency(frequency)) {
    if (!isInt(reminderDay) || reminderDay < 0 || reminderDay > 6) {
      fields.reminder_day = "יום הזכרה חייב להיות בין 0 (ראשון) ל-6 (שבת)";
    }
  } else if (!isInt(reminderDay) || reminderDay < 1 || reminderDay > 31) {
    fields.reminder_day = "יום הזכרה חייב להיות בין 1 ל-31";
  }
  if (!VALID_PERIOD_TARGETS.has(periodTarget)) {
    fields.period_target = "ערך חייב להיות current או previous";
  }
  if (typeof enabled !== "boolean") {
    fields.enabled = "ערך חייב להיות בוליאני";
  }
  throwIfInvalid(fields);

  const streamId = await reminderRepo.insertStream(
    {
      stream_kind: "bonus",
      bonus_type_id: bonusTypeId,
      enabled,
    },
    conn,
  );

  const effectiveFrom = snapEffectiveFrom(todayInIsrael(), frequency);
  const scheduleId = await reminderRepo.insertScheduleEntry(
    {
      stream_id: streamId,
      effective_from: effectiveFrom,
      reminder_day: reminderDay,
      period_target: periodTarget,
      note: null,
      updated_by: null,
    },
    conn,
  );

  return { stream_id: streamId, schedule_id: scheduleId };
}

/**
 * מחיקת stream של בונוס לפני hard delete של ה-bonus_type, או כחלק מ-reset.
 * חייב לרוץ בתוך טרנזקציה של bonus.service (conn חובה).
 * נדרש בגלל FK RESTRICT על reminder_streams.bonus_type_id.
 *
 * שורות reminder_schedule נמחקות אוטומטית בזכות
 * fk_reminder_schedule_stream ON DELETE CASCADE.
 */
export async function deleteStreamForBonus(bonusTypeId, conn) {
  const stream = await reminderRepo.findStreamByBonusTypeId(bonusTypeId, conn);
  if (!stream) return false;
  await reminderRepo.deleteStream(stream.id, conn);
  return true;
}

/**
 * איפוס stream של בונוס שעבר שינוי frequency (Backlog #7):
 *   (1) מחיקת ה-stream הקיים (CASCADE מנקה גם schedule).
 *   (2) יצירת stream + schedule דיפולטיים לפי ה-frequency החדש.
 *
 * daily / one_time → רק מחיקה (no-op על create).
 * weekly / monthly → reset מלא עם defaults מתאימים.
 *
 * חייב לרוץ בתוך טרנזקציה של bonus.service (conn חובה).
 */
export async function resetStreamForBonus(
  bonusTypeId,
  newFrequency,
  options,
  conn,
) {
  await deleteStreamForBonus(bonusTypeId, conn);
  if (newFrequency === "weekly" || newFrequency === "monthly") {
    return await createDefaultStreamForBonus(
      bonusTypeId,
      newFrequency,
      options ?? {},
      conn,
    );
  }
  return null;
}
