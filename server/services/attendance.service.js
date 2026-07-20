import * as attendanceRepo from "../repositories/attendance.repository.js";
import * as bonusService from "./bonus.service.js";
import * as avreichService from "./avreich.service.js";
import { AppError } from "../utils/AppError.js";
import { rethrowAsAppError } from "../utils/dbError.mapper.js";
import {
  normalizeTime,
  timeToSeconds,
  eventTimeToSeconds,
  diffMinutes,
  todayInIsrael,
  currentSecondsInIsrael,
  formatHMS,
  formatDuration,
} from "../utils/time.js";

/** חיפוש session קיים לפי מפתח עסקי (אברך + סדר + תאריך). לשימוש שירותים אחרים. */
export async function getSessionByKey(avreichId, sederId, date) {
  try {
    return await attendanceRepo.findSessionByKey(avreichId, sederId, date);
  } catch (error) {
    rethrowAsAppError(error);
  }
}

/**
 * זיווג events לזוגות כניסה/יציאה כרונולוגיים.
 * entry בלי exit = זוג פתוח (עדיין בפנים).
 */
function pairEvents(events) {
  const pairs = [];
  let currentEntry = null;

  for (const ev of events) {
    if (ev.event_type === "entry") {
      if (currentEntry) {
        pairs.push({ entry: currentEntry, exit: null });
      }
      currentEntry = ev;
    } else if (ev.event_type === "exit") {
      pairs.push({ entry: currentEntry, exit: ev });
      currentEntry = null;
    }
  }

  if (currentEntry) {
    pairs.push({ entry: currentEntry, exit: null });
  }
  return pairs;
}

function computeFlags(pairs, sederStartTime, sederEndTime) {
  if (!pairs.length) {
    return {
      status: "absent",
      arrived_on_time: null,
      stayed_to_end: null,
      total_seconds: null,
    };
  }

  const sederStartSec = timeToSeconds(sederStartTime);
  const sederEndSec = timeToSeconds(sederEndTime);
  const sederDurationSec = sederEndSec - sederStartSec;

  const firstEntry = pairs[0].entry;
  const lastPair = pairs[pairs.length - 1];

  const entrySec = eventTimeToSeconds(firstEntry.event_time);
  const arrivedOnTime = entrySec <= sederStartSec;

  let stayedToEnd = null;
  if (lastPair.exit) {
    const exitSec = eventTimeToSeconds(lastPair.exit.event_time);
    stayedToEnd = exitSec >= sederEndSec;
  }

  let totalSeconds = 0;
  for (const pair of pairs) {
    if (pair.entry && pair.exit) {
      totalSeconds += diffMinutes(pair.entry.event_time, pair.exit.event_time) * 60;
    } else if (pair.entry) {
      // זוג פתוח: cap = min(עכשיו בישראל, סוף הסדר) — אם זה היום; אחרת סוף הסדר.
      const entryDateStr = pair.entry.event_time.slice(0, 10);
      const entrySecLocal = eventTimeToSeconds(pair.entry.event_time);
      const capSec =
        entryDateStr === todayInIsrael()
          ? Math.min(currentSecondsInIsrael(), sederEndSec)
          : sederEndSec;
      totalSeconds += Math.max(0, capSec - entrySecLocal);
    }
  }

  totalSeconds = Math.round(totalSeconds);

  const status =
    totalSeconds >= sederDurationSec * 0.9 ? "present" : "partial";

  return {
    status,
    arrived_on_time: arrivedOnTime,
    stayed_to_end: stayedToEnd,
    total_seconds: totalSeconds,
  };
}

/** האם `date` ("YYYY-MM-DD") נופל בתוך אחת מתקופות השיוך (inclusive, valid_to=null=פתוח). */
function isDateAssigned(date, periods) {
  for (const p of periods) {
    if (date >= p.valid_from && (p.valid_to == null || date <= p.valid_to)) {
      return true;
    }
  }
  return false;
}

function formatPairsForResponse(pairs) {
  return pairs.map((p) => ({
    entry_id: p.entry?.id ?? null,
    entry_time: p.entry?.event_time ?? null,
    entry_source: p.entry?.source_method ?? null,
    exit_id: p.exit?.id ?? null,
    exit_time: p.exit?.event_time ?? null,
    exit_source: p.exit?.source_method ?? null,
    entry_note: p.entry?.note ?? null,
    duration_seconds:
      p.entry && p.exit
        ? Math.round(diffMinutes(p.entry.event_time, p.exit.event_time) * 60)
        : null,
  }));
}

/**
 * בדיקת כל invariants של תקופת אונס לפני CREATE ו-UPDATE.
 * מקבלת את נתוני הסדר (seder) מהקורא — ללא fetch כפול.
 *
 * סדר בדיקות:
 * 1. absent_from < absent_to
 * 2. בתוך טווח הסדר
 * 3. XOR ones_type (כל התקופות כולל rejected — נדחה תופס משבצת)
 * 4. חפיפה בין תקופות אונס
 * 5. חפיפה ones↔attendance
 */
async function assertOnesInvariants({
  avreichId,
  sederId,
  date,
  ones_type,
  absent_from,
  absent_to,
  seder,
  excludeOnesId,
}) {
  const fromSec = timeToSeconds(absent_from);
  const toSec = timeToSeconds(absent_to);
  const sederStartSec = timeToSeconds(seder.start_time);
  const sederEndSec = timeToSeconds(seder.end_time);

  if (fromSec >= toSec) {
    throw new AppError({
      statusCode: 400,
      code: "INVALID_TIME_RANGE",
      message: "שעת הסיום חייבת להיות אחרי שעת ההתחלה",
      fields: { absent_to: "חייבת להיות אחרי שעת ההתחלה" },
    });
  }

  if (fromSec < sederStartSec || toSec > sederEndSec) {
    throw new AppError({
      statusCode: 400,
      code: "OUT_OF_SEDER_RANGE",
      message: "הזמנים חייבים להיות בתוך טווח הסדר",
      fields: { absent_from: "מחוץ לטווח הסדר" },
    });
  }

  // שליפת תקופות קיימות (מלבד זו שנערכת) — כולל rejected (תופס משבצת-זמן)
  const otherPeriods = await attendanceRepo.findOnesPeriodsForKey(
    avreichId,
    sederId,
    date,
    excludeOnesId,
  );

  // XOR ones_type
  const hasOtherRegular = otherPeriods.some((p) => p.ones_type === "regular");
  const hasOtherPartial = otherPeriods.some((p) => p.ones_type === "partial");

  if (ones_type === "regular" && (hasOtherRegular || hasOtherPartial)) {
    throw new AppError({
      statusCode: 409,
      code: "CONFLICT_ONES_TYPE",
      message: "לא ניתן לרשום היעדרות מלאה כאשר קיימות תקופות אונס אחרות",
    });
  }
  if (ones_type === "partial" && hasOtherRegular) {
    throw new AppError({
      statusCode: 409,
      code: "CONFLICT_ONES_TYPE",
      message: "לא ניתן לרשום אונס חלקי כאשר קיים אונס של היעדרות מלאה",
    });
  }

  // חפיפה בין תקופות אונס (inclusive)
  for (const p of otherPeriods) {
    const pFrom = timeToSeconds(p.absent_from);
    const pTo = timeToSeconds(p.absent_to);
    if (fromSec <= pTo && toSec >= pFrom) {
      throw new AppError({
        statusCode: 409,
        code: "OVERLAPPING_PERIODS",
        message: "הזמנים חופפים לתקופת אונס קיימת",
        fields: { absent_from: "חופף לתקופה קיימת" },
      });
    }
  }

  // חפיפה ones↔attendance (inclusive)
  // eventTimeToSeconds — על DATETIME strings; timeToSeconds — על TIME strings. שניהן = שניות מחצות.
  const session = await attendanceRepo.findSessionByKey(avreichId, sederId, date);
  if (session) {
    const events = await attendanceRepo.findEventsBySessionId(session.id);
    const pairs = pairEvents(events);
    for (const pair of pairs) {
      if (!pair.entry) continue;
      const pairStart = eventTimeToSeconds(pair.entry.event_time);
      const pairEnd = pair.exit
        ? eventTimeToSeconds(pair.exit.event_time)
        : sederEndSec;
      if (fromSec <= pairEnd && toSec >= pairStart) {
        throw new AppError({
          statusCode: 409,
          code: "ONES_OVERLAPS_ATTENDANCE",
          message: "הזמנים חופפים לנוכחות מדווחת",
          fields: { absent_from: "חופף לכניסה/יציאה קיימת" },
        });
      }
    }
  }
}

export async function getByDateAndSeder(date, sederId) {
  try {
    const rows = await attendanceRepo.findAssignedWithSessions(date, sederId);
    if (!rows.length) return [];

    const sessionIds = rows
      .map((r) => r.session_id)
      .filter(Boolean);
    const avreichIds = rows.map((r) => r.avreich_id);

    const [allEvents, availableBonuses, dailyReports, onesList] =
      await Promise.all([
        attendanceRepo.findEventsBySessionIds(sessionIds),
        bonusService.getAvailableForSeder(sederId, { frequency: "daily" }),
        bonusService.getDailyReportsForAvreichim(date, avreichIds),
        attendanceRepo.findOnesByDateAndSeder(date, sederId),
      ]);

    const eventsBySession = new Map();
    for (const ev of allEvents) {
      if (!eventsBySession.has(ev.session_id)) {
        eventsBySession.set(ev.session_id, []);
      }
      eventsBySession.get(ev.session_id).push(ev);
    }

    const bonusMetaByCode = new Map(
      availableBonuses.map((b) => [b.code, b]),
    );

    const reportsByAvreich = new Map();
    for (const r of dailyReports) {
      const list = reportsByAvreich.get(r.avreich_id) ?? [];
      list.push(r);
      reportsByAvreich.set(r.avreich_id, list);
    }

    // אגירת תקופות לפי אברך — מערך (לא overwrite)
    const onesByAvreich = new Map();
    for (const o of onesList) {
      const list = onesByAvreich.get(o.avreich_id) ?? [];
      list.push({
        id: o.id,
        ones_type: o.ones_type,
        absent_from: o.absent_from,
        absent_to: o.absent_to,
        reason: o.reason,
        status: o.status,
        form_submitted: !!o.form_submitted,
        source_method: o.source_method,
        reported_at: o.created_at,
        reported_by_name:
          o.reporter_first_name && o.reporter_last_name
            ? `${o.reporter_first_name} ${o.reporter_last_name}`
            : null,
        phone_label: o.phone_label,
        reviewed_at: o.reviewed_at,
        reviewed_by_name:
          o.reviewer_first_name && o.reviewer_last_name
            ? `${o.reviewer_first_name} ${o.reviewer_last_name}`
            : null,
      });
      onesByAvreich.set(o.avreich_id, list);
    }

    return rows.map((row) => {
      const events = row.session_id
        ? eventsBySession.get(row.session_id) ?? []
        : [];
      const pairs = pairEvents(events);
      const flags = computeFlags(
        pairs,
        row.seder_start_time,
        row.seder_end_time,
      );

      const avreichReports = reportsByAvreich.get(row.avreich_id) ?? [];
      const reported = [];
      for (const r of avreichReports) {
        const meta = bonusMetaByCode.get(r.bonus_code);
        if (!meta) continue;
        // per_seder daily: מציג רק אם הדיווח שייך לסדר הנוכחי (sederId מהקונטקסט).
        // per_avreich daily: מציג תמיד (cross-seder, נשמר עם seder_id=NULL).
        if (meta.scope === "per_seder" && r.seder_id !== sederId) continue;
        reported.push({ bonus_code: r.bonus_code, value: r.value ?? null });
      }

      const periods = onesByAvreich.get(row.avreich_id) ?? [];
      const activePeriods = periods.filter((p) => p.status !== "rejected");
      const hasRegular = activePeriods.some((p) => p.ones_type === "regular");
      const hasPartial = activePeriods.some((p) => p.ones_type === "partial");

      const displayStatus = hasRegular
        ? "ones_regular"
        : hasPartial
          ? "ones_partial"
          : flags.status;

      return {
        avreich_id: row.avreich_id,
        first_name: row.first_name,
        last_name: row.last_name,
        session_id: row.session_id ?? null,
        note: row.note ?? null,
        ...flags,
        status: displayStatus,
        events: formatPairsForResponse(pairs),
        bonuses: {
          available: availableBonuses,
          reported,
        },
        ones: periods.length ? { periods } : null,
      };
    });
  } catch (error) {
    rethrowAsAppError(error);
  }
}

/**
 * סיכום נוכחות לטווח תאריכים (שבוע / חודש).
 * מחשב סטטוס יומי per (אברך, תאריך) תוך שימוש חוזר ב-pairEvents ו-computeFlags.
 * מחזיר: { avreichim: [...], dates: [...] }
 */
export async function getSummaryByRange(sederId, from, to) {
  try {
    if (!sederId || !from || !to) {
      throw new AppError({
        statusCode: 400,
        code: "MISSING_PARAMS",
        message: "חסרים פרמטרים: seder_id, from, to הם שדות חובה",
      });
    }

    if (from > to) {
      throw new AppError({
        statusCode: 400,
        code: "INVALID_RANGE",
        message: "תאריך ההתחלה חייב להיות לפני תאריך הסיום",
      });
    }

    // מניעת טעינות כבדות — מקסימום 31 יום
    const diffMs = new Date(`${to}T12:00:00`).getTime() - new Date(`${from}T12:00:00`).getTime();
    const diffDays = Math.round(diffMs / 86_400_000);
    if (diffDays > 31) {
      throw new AppError({
        statusCode: 400,
        code: "RANGE_TOO_LARGE",
        message: "טווח הבקשה לא יכול לעלות על 31 יום",
      });
    }

    const [sessionRows, onesRows] = await Promise.all([
      attendanceRepo.findSessionsInRange(sederId, from, to),
      attendanceRepo.findOnesInRange(sederId, from, to),
    ]);

    if (!sessionRows.length) {
      return {
        avreichim: [],
        dates: [],
        bonuses_catalog: { daily: [], weekly: [], monthly: [] },
      };
    }

    // --- בניית מפת אברכים (סדר שמירה לפי ORDER BY מהשאילתה) ---
    // avreichId → { meta, sessionsByDate, assignmentPeriods[] }
    // אברך עם מספר תקופות שיוך → מספר שורות מה-query, sessions עלולים להיכפל — Map מונע כפילות.
    const avreichMap = new Map();
    for (const row of sessionRows) {
      if (!avreichMap.has(row.avreich_id)) {
        avreichMap.set(row.avreich_id, {
          avreich_id: row.avreich_id,
          first_name: row.first_name,
          last_name: row.last_name,
          seder_start_time: row.seder_start_time,
          seder_end_time: row.seder_end_time,
          sessionsByDate: new Map(),
          assignmentPeriods: [],
          _seenPeriodKeys: new Set(),
        });
      }
      const data = avreichMap.get(row.avreich_id);

      if (row.session_id != null) {
        const dateStr = typeof row.session_date === "string"
          ? row.session_date.slice(0, 10)
          : formatDateLocal(row.session_date);
        data.sessionsByDate.set(dateStr, row.session_id);
      }

      const vf = typeof row.assignment_valid_from === "string"
        ? row.assignment_valid_from.slice(0, 10)
        : formatDateLocal(row.assignment_valid_from);
      const vt = row.assignment_valid_to == null
        ? null
        : (typeof row.assignment_valid_to === "string"
          ? row.assignment_valid_to.slice(0, 10)
          : formatDateLocal(row.assignment_valid_to));
      const periodKey = `${vf}|${vt}`;
      if (!data._seenPeriodKeys.has(periodKey)) {
        data._seenPeriodKeys.add(periodKey);
        data.assignmentPeriods.push({ valid_from: vf, valid_to: vt });
      }
    }

    // --- שליפת events לכל sessions שנמצאו ---
    const allSessionIds = [];
    for (const data of avreichMap.values()) {
      for (const sessionId of data.sessionsByDate.values()) {
        allSessionIds.push(sessionId);
      }
    }
    const allEvents = allSessionIds.length
      ? await attendanceRepo.findEventsBySessionIds(allSessionIds)
      : [];

    const eventsBySession = new Map();
    for (const ev of allEvents) {
      if (!eventsBySession.has(ev.session_id)) {
        eventsBySession.set(ev.session_id, []);
      }
      eventsBySession.get(ev.session_id).push(ev);
    }

    // --- בניית מפת אונסים: avreichId → Map<dateStr, { regular, partial, pending, exceptionsToHandle }> ---
    // מסנן רשומות rejected — אותו כלל כמו getByDateAndSeder
    // pending=true כשהאונס עדיין לא אושר (status === 'pending')
    const onesMap = new Map();
    for (const o of onesRows) {
      if (o.status === "rejected") continue;
      if (!onesMap.has(o.avreich_id)) {
        onesMap.set(o.avreich_id, new Map());
      }
      const dateMap = onesMap.get(o.avreich_id);
      // ones_date מגיע כ-string "YYYY-MM-DD" (mysql2 dateStrings mode)
      const dateStr = typeof o.ones_date === "string"
        ? o.ones_date.slice(0, 10)
        : formatDateLocal(o.ones_date);
      if (!dateMap.has(dateStr)) {
        dateMap.set(dateStr, {
          regular: false,
          partial: false,
          pending: false,
          exceptionsToHandle: 0,
          pendingCount: 0,
          missingFormCount: 0,
        });
      }
      const entry = dateMap.get(dateStr);
      if (o.ones_type === "regular") entry.regular = true;
      if (o.ones_type === "partial") entry.partial = true;
      if (o.status === "pending") {
        entry.pending = true;
        if (o.form_submitted) {
          entry.pendingCount++;
        } else {
          entry.missingFormCount++;
        }
        entry.exceptionsToHandle++;
      }
    }

    // --- יצירת מערך כל התאריכים בטווח ---
    // UTC midnight + setUTCDate — ללא תלות ב-TZ של ה-OS (עקבי עם כלל time-handling)
    const dates = [];
    let cur = from;
    while (cur <= to) {
      dates.push(cur);
      const d = new Date(`${cur}T00:00:00Z`);
      d.setUTCDate(d.getUTCDate() + 1);
      cur = d.toISOString().slice(0, 10);
    }

    // --- חישוב סטטוס per (אברך, תאריך) וצבירת totals ---
    const avreichim = [];
    for (const data of avreichMap.values()) {
      const days = [];
      const totals = {
        present: 0,
        partial: 0,
        absent: 0,
        ones_regular: 0,
        ones_partial: 0,
        not_assigned: 0,
        total: 0,
        auto_exit_days: 0,
        auto_exit_dates: [],
        exceptions_to_handle: 0,
        exceptions_pending: 0,
        exceptions_missing_form: 0,
        first_exception_date: null,
      };

      for (const date of dates) {
        const assigned = isDateAssigned(date, data.assignmentPeriods);

        if (!assigned) {
          days.push({ date, status: "not_assigned", auto_exit: false, ones_pending: false });
          totals.not_assigned++;
          continue;
        }

        totals.total++;

        const sessionId = data.sessionsByDate.get(date) ?? null;
        const onesForDate = onesMap.get(data.avreich_id)?.get(date) ?? null;

        let status;
        let auto_exit = false;
        const ones_pending = onesForDate?.pending ?? false;

        if (onesForDate?.regular) {
          status = "ones_regular";
        } else if (onesForDate?.partial) {
          status = "ones_partial";
        } else if (sessionId != null) {
          const events = eventsBySession.get(sessionId) ?? [];
          const pairs = pairEvents(events);
          const flags = computeFlags(pairs, data.seder_start_time, data.seder_end_time);
          status = flags.status;
          auto_exit = events.some(
            (ev) => ev.event_type === "exit" && ev.source_method === "auto",
          );
        } else {
          status = "absent";
        }

        days.push({ date, status, auto_exit, ones_pending });

        if (auto_exit) {
          totals.auto_exit_days++;
          totals.auto_exit_dates.push(date);
        }
        totals.exceptions_to_handle += onesForDate?.exceptionsToHandle ?? 0;
        totals.exceptions_pending += onesForDate?.pendingCount ?? 0;
        totals.exceptions_missing_form += onesForDate?.missingFormCount ?? 0;
        if (!totals.first_exception_date && onesForDate?.exceptionsToHandle) {
          totals.first_exception_date = date;
        }

        if (status === "ones_regular") totals.ones_regular++;
        else if (status === "ones_partial") totals.ones_partial++;
        else totals[status]++;
      }

      avreichim.push({
        avreich_id: data.avreich_id,
        first_name: data.first_name,
        last_name: data.last_name,
        days,
        totals,
        assignment_periods: data.assignmentPeriods,
        daily_bonus_reports: {},
        weekly_bonus_reports: [],
        monthly_bonus_reports: [],
      });
    }

    // --- שליפת קטלוג בונוסים + דיווחים בטווח (יומיים + שבועיים + חודשיים) ---
    // ארכיטקטורה: attendance.service קורא ל-bonus.service (לא ל-bonusRepo ישירות).
    const avreichIds = avreichim.map((a) => a.avreich_id);
    const [
      dailyCatalog,
      weeklyCatalog,
      monthlyCatalog,
      dailyReports,
      weeklyReports,
      monthlyReports,
    ] = await Promise.all([
      bonusService.getAvailableForSeder(sederId, { frequency: "daily" }),
      bonusService.getAvailableForSeder(sederId, { frequency: "weekly" }),
      bonusService.getAvailableForSeder(sederId, { frequency: "monthly" }),
      bonusService.getDailyReportsInRange(sederId, from, to, avreichIds),
      bonusService.getWeeklyReportsInRange(sederId, from, to, avreichIds),
      bonusService.getMonthlyReportsInRange(sederId, from, to, avreichIds),
    ]);

    // --- בניית מפות חיפוש לדיווחים ---
    const dailyCatalogMap = new Map(dailyCatalog.map((b) => [b.code, b]));
    const weeklyCatalogMap = new Map(weeklyCatalog.map((b) => [b.code, b]));
    const monthlyCatalogMap = new Map(monthlyCatalog.map((b) => [b.code, b]));

    // avreich_id → { dateStr → BonusReported[] }
    const dailyByAvreich = new Map();
    for (const r of dailyReports) {
      const meta = dailyCatalogMap.get(r.bonus_code);
      if (!meta) continue;
      // per_seder: רק דיווחים של הסדר הזה. per_avreich: cross-seder, מציג תמיד.
      if (meta.scope === "per_seder" && r.seder_id !== sederId) continue;
      const dateStr = typeof r.report_date === "string"
        ? r.report_date.slice(0, 10)
        : formatDateLocal(r.report_date);
      let byDate = dailyByAvreich.get(r.avreich_id);
      if (!byDate) {
        byDate = new Map();
        dailyByAvreich.set(r.avreich_id, byDate);
      }
      const list = byDate.get(dateStr) ?? [];
      list.push({ bonus_code: r.bonus_code, value: r.value ?? null });
      byDate.set(dateStr, list);
    }

    // avreich_id → BonusReported[] (שטוח — הלקוח מסנן לפי שבוע נוכחי על פי הקטלוג)
    const weeklyByAvreich = new Map();
    for (const r of weeklyReports) {
      const meta = weeklyCatalogMap.get(r.bonus_code);
      if (!meta) continue;
      if (meta.scope === "per_seder" && r.seder_id !== sederId) continue;
      const list = weeklyByAvreich.get(r.avreich_id) ?? [];
      list.push({ bonus_code: r.bonus_code, value: r.value ?? null });
      weeklyByAvreich.set(r.avreich_id, list);
    }

    // avreich_id → BonusReported[] (חודשי — תקופה אחת לכל חודש ובונוס)
    const monthlyByAvreich = new Map();
    for (const r of monthlyReports) {
      const meta = monthlyCatalogMap.get(r.bonus_code);
      if (!meta) continue;
      if (meta.scope === "per_seder" && r.seder_id !== sederId) continue;
      const list = monthlyByAvreich.get(r.avreich_id) ?? [];
      list.push({ bonus_code: r.bonus_code, value: r.value ?? null });
      monthlyByAvreich.set(r.avreich_id, list);
    }

    // --- הצמדת דיווחים לכל אברך ---
    for (const av of avreichim) {
      const dailyMap = dailyByAvreich.get(av.avreich_id);
      if (dailyMap) {
        for (const [date, reports] of dailyMap.entries()) {
          av.daily_bonus_reports[date] = reports;
        }
      }
      av.weekly_bonus_reports = weeklyByAvreich.get(av.avreich_id) ?? [];
      av.monthly_bonus_reports = monthlyByAvreich.get(av.avreich_id) ?? [];
    }

    return {
      avreichim,
      dates,
      bonuses_catalog: { daily: dailyCatalog, weekly: weeklyCatalog, monthly: monthlyCatalog },
    };
  } catch (error) {
    rethrowAsAppError(error);
  }
}

/** תקרת-בטיחות לטווח ייצוא — שנה מלאה (כולל מעוברת), inclusive. נגד טעות-קלט. */
const EXPORT_MAX_RANGE_DAYS = 366;

const EXPORT_STATUS_LABELS = {
  present: "נוכח",
  partial: "חלקי",
  absent: "חסר",
};

/** כן/לא/"" מדגל boolean-nullable (arrived_on_time / stayed_to_end). */
function formatFlag(value) {
  if (value == null) return "";
  return value ? "כן" : "לא";
}

/**
 * מפתח מצב-אונס יציב מ-`attendance_ones` — מקור-אמת יחיד לתווית ו-status_code.
 * הערה — המונח בייצוא הוא "אילוץ" ולא "אונס" (בכוונה, אקסל בלבד): מנהל הכולל
 * גולש עם סינון נטפרי שחוסם את המילה "אונס" ומציג במקומה "xxxx" בקובץ המיוצא.
 * "אילוץ" הוא מונח נרדף (נסיבות שכופות היעדרות) ונקי מהחסימה. שאר המערכת (טאב
 * יומי/סיכום/לקוח) עדיין משתמשת ב"אונס" — ראה backlog להחלה מלאה עתידית.
 */
export function onesStatusKey(period) {
  if (period.status === "approved") return "approved";
  if (period.status === "rejected") return "rejected";
  return period.form_submitted ? "pending_approval" : "pending_form";
}

const ONES_STATUS_LABELS = {
  pending_form: "אילוץ - ממתין לטופס",
  pending_approval: "אילוץ - ממתין לאישור",
  approved: "אילוץ - אושר",
  rejected: "אילוץ - נדחה",
};

export function onesStatusLabel(period) {
  return ONES_STATUS_LABELS[onesStatusKey(period)];
}

export function onesStatusCode(period) {
  return `ones_${onesStatusKey(period)}`;
}

/** שרשור הערות entry+exit הלא-ריקות של זוג (מופרד בפסיק). */
function pairNote(pair) {
  return [pair.entry?.note, pair.exit?.note]
    .map((n) => (n == null ? "" : String(n).trim()))
    .filter((n) => n !== "")
    .join(", ");
}

/**
 * בונה את תאי הבונוסים לשורה לפי העמודות הדינמיות:
 *  - boolean שדווח → "✓"; select שדווח → תווית האופציה; לא דווח → "".
 */
function buildExportBonusCells(bonusColumns, reportedList, bonusMetaByCode) {
  const reportedByCode = new Map(
    reportedList.map((r) => [r.bonus_code, r.value ?? null]),
  );
  const cells = {};
  for (const col of bonusColumns) {
    if (!reportedByCode.has(col.code)) {
      cells[col.code] = "";
      continue;
    }
    const value = reportedByCode.get(col.code);
    const meta = bonusMetaByCode.get(col.code);
    if (meta?.value_type === "boolean") {
      cells[col.code] = "✓";
    } else if (meta?.value_type === "select") {
      const opt = meta.options?.find((o) => o.value === value);
      cells[col.code] = opt?.label ?? (value ?? "");
    } else {
      cells[col.code] = value ?? "";
    }
  }
  return cells;
}

/**
 * דוח נוכחות מפורט לייצוא אקסל — טווח תאריכים + סדר.
 * מחזיר JSON מפורמט-לתצוגה (סטטוס/זמנים/משך/בונוסים בעברית) — הלקוח רק בונה xlsx.
 *
 * אסטרטגיה (batch, לא N+1): שליפה אחת של sessions/ones/events/bonus-reports לכל הטווח,
 * ואז בנייה בזיכרון פר-תאריך תוך שימוש ב-pairEvents/computeFlags (אותם primitives כמו הטאב היומי).
 * נכללים רק תאריכים עם ≥1 session; לכל תאריך כזה — כל האברכים המשויכים בו (כולל "חסר").
 * אונס חלקי → שורה נפרדת לכל תקופה פעילה.
 */
export async function buildExportReport(sederId, from, to) {
  try {
    if (!sederId || !from || !to) {
      throw new AppError({
        statusCode: 400,
        code: "MISSING_PARAMS",
        message: "חסרים פרמטרים: seder_id, from, to הם שדות חובה",
      });
    }
    if (from > to) {
      throw new AppError({
        statusCode: 400,
        code: "INVALID_RANGE",
        message: "תאריך ההתחלה חייב להיות לפני תאריך הסיום",
      });
    }

    const rangeDays =
      Math.floor(
        (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) /
          86400000,
      ) + 1;
    if (rangeDays > EXPORT_MAX_RANGE_DAYS) {
      throw new AppError({
        statusCode: 400,
        code: "RANGE_TOO_LARGE",
        message: `הטווח המרבי לייצוא הוא שנה (${EXPORT_MAX_RANGE_DAYS} ימים)`,
      });
    }

    const seder = await attendanceRepo.findSederById(sederId);
    if (!seder) {
      throw new AppError({
        statusCode: 404,
        code: "SEDER_NOT_FOUND",
        message: "סדר לא נמצא",
      });
    }

    const [sessionRows, onesRows, dailyCatalog] = await Promise.all([
      attendanceRepo.findSessionsInRange(sederId, from, to),
      attendanceRepo.findOnesInRangeWithTimes(sederId, from, to),
      bonusService.getAvailableForSeder(sederId, { frequency: "daily" }),
    ]);

    // עמודות דינמיות — ממוין display_order (getAvailableForSeder כבר ממויין)
    const bonusColumns = dailyCatalog.map((b) => ({
      code: b.code,
      name: b.name,
      value_type: b.value_type,
    }));
    const bonusMetaByCode = new Map(dailyCatalog.map((b) => [b.code, b]));
    // תאי בונוס ריקים — ערכי הבונוס שייכים לאברך-ליום (לא לקטע-זמן), ולכן
    // מוצגים רק בשורה הראשונה של הקבוצה; שאר השורות מקבלות את התאים הריקים האלה.
    const emptyBonusCells = Object.fromEntries(
      bonusColumns.map((c) => [c.code, ""]),
    );

    const emptyResult = {
      seder_name: seder.name,
      from,
      to,
      bonus_columns: bonusColumns,
      rows: [],
    };

    if (!sessionRows.length) return emptyResult;

    // --- מפת אברכים: meta + sessionsByDate + assignmentPeriods (כמו getSummaryByRange) ---
    const avreichMap = new Map();
    const datesWithSessions = new Set();
    for (const row of sessionRows) {
      if (!avreichMap.has(row.avreich_id)) {
        avreichMap.set(row.avreich_id, {
          avreich_id: row.avreich_id,
          first_name: row.first_name,
          last_name: row.last_name,
          personal_code: row.personal_code,
          sessionsByDate: new Map(),
          assignmentPeriods: [],
          _seenPeriodKeys: new Set(),
        });
      }
      const data = avreichMap.get(row.avreich_id);

      if (row.session_id != null) {
        const dateStr = formatDateLocal(row.session_date);
        data.sessionsByDate.set(dateStr, row.session_id);
        datesWithSessions.add(dateStr);
      }

      const vf = formatDateLocal(row.assignment_valid_from);
      const vt =
        row.assignment_valid_to == null
          ? null
          : formatDateLocal(row.assignment_valid_to);
      const periodKey = `${vf}|${vt}`;
      if (!data._seenPeriodKeys.has(periodKey)) {
        data._seenPeriodKeys.add(periodKey);
        data.assignmentPeriods.push({ valid_from: vf, valid_to: vt });
      }
    }

    if (!datesWithSessions.size) return emptyResult;

    // --- events לכל ה-sessions בטווח ---
    const allSessionIds = [];
    for (const data of avreichMap.values()) {
      for (const id of data.sessionsByDate.values()) allSessionIds.push(id);
    }
    const allEvents = allSessionIds.length
      ? await attendanceRepo.findEventsBySessionIds(allSessionIds)
      : [];
    const eventsBySession = new Map();
    for (const ev of allEvents) {
      const list = eventsBySession.get(ev.session_id) ?? [];
      list.push(ev);
      eventsBySession.set(ev.session_id, list);
    }

    // --- אונסים: avreich → date → periods[] (כולל rejected — מוצג בדוח) ---
    const onesByAvreichDate = new Map();
    for (const o of onesRows) {
      const dateStr = formatDateLocal(o.ones_date);
      let byDate = onesByAvreichDate.get(o.avreich_id);
      if (!byDate) {
        byDate = new Map();
        onesByAvreichDate.set(o.avreich_id, byDate);
      }
      const list = byDate.get(dateStr) ?? [];
      list.push(o);
      byDate.set(dateStr, list);
    }

    // --- דיווחי בונוסים יומיים בטווח (כבר מסונן scope ב-SQL) ---
    const avreichIds = [...avreichMap.keys()];
    const dailyReports = await bonusService.getDailyReportsInRange(
      sederId,
      from,
      to,
      avreichIds,
    );
    const reportsByAvreichDate = new Map();
    for (const r of dailyReports) {
      const dateStr = formatDateLocal(r.report_date);
      let byDate = reportsByAvreichDate.get(r.avreich_id);
      if (!byDate) {
        byDate = new Map();
        reportsByAvreichDate.set(r.avreich_id, byDate);
      }
      const list = byDate.get(dateStr) ?? [];
      list.push({ bonus_code: r.bonus_code, value: r.value ?? null });
      byDate.set(dateStr, list);
    }

    // --- בניית שורות: תאריך (כרונולוגי) → אברך (last_name, first_name) ---
    const sortedDates = [...datesWithSessions].sort();
    const rows = [];

    for (const date of sortedDates) {
      for (const data of avreichMap.values()) {
        if (!isDateAssigned(date, data.assignmentPeriods)) continue;

        const name = `${data.last_name} ${data.first_name}`;
        const reported =
          reportsByAvreichDate.get(data.avreich_id)?.get(date) ?? [];
        const bonuses = buildExportBonusCells(
          bonusColumns,
          reported,
          bonusMetaByCode,
        );

        // --- בניית שורות היום לאברך: קטעי-זמן שלא חופפים, כל קטע שורה אחת ---
        // אונס ונוכחות אינם הדדית-בלעדיים: אונס פעיל לא חופף לנוכחות (נאכף בשרת),
        // ואונס נדחה מוצג כתיעוד לצד הנוכחות האמיתית. "חסר" רק כשאין כלום.
        const dayRows = [];

        // אונס: שורה לכל רשומה (כל הסטטוסים, כולל נדחה), הסטטוס משובץ בתווית
        const periods = onesByAvreichDate.get(data.avreich_id)?.get(date) ?? [];
        for (const p of periods) {
          const onesStatus = onesStatusLabel(p);
          const onesNote = p.reason ?? "";
          if (p.ones_type === "partial") {
            const durationSec = Math.max(
              0,
              timeToSeconds(p.absent_to) - timeToSeconds(p.absent_from),
            );
            dayRows.push({
              sortKey: timeToSeconds(p.absent_from),
              row: {
                date,
                name,
                status: onesStatus,
                arrived_on_time: "",
                stayed_to_end: "",
                entry_time: formatHMS(p.absent_from),
                exit_time: formatHMS(p.absent_to),
                duration: formatDuration(durationSec),
                note: onesNote,
                bonuses,
                avreich_id: data.avreich_id,
                personal_code: data.personal_code,
                row_kind: "ones",
                status_code: onesStatusCode(p),
                auto_exit: false,
              },
            });
          } else {
            // regular — כל הסדר; זמנים ריקים
            dayRows.push({
              sortKey: timeToSeconds(p.absent_from),
              row: {
                date,
                name,
                status: onesStatus,
                arrived_on_time: "",
                stayed_to_end: "",
                entry_time: "",
                exit_time: "",
                duration: "—",
                note: onesNote,
                bonuses,
                avreich_id: data.avreich_id,
                personal_code: data.personal_code,
                row_kind: "ones",
                status_code: onesStatusCode(p),
                auto_exit: false,
              },
            });
          }
        }

        // נוכחות: שורה לכל זוג כניסה/יציאה (עצמאית פר-זוג)
        const sessionId = data.sessionsByDate.get(date) ?? null;
        const events = sessionId != null ? eventsBySession.get(sessionId) ?? [] : [];
        const pairs = pairEvents(events);

        for (const pair of pairs) {
          const entry_time = pair.entry ? formatHMS(pair.entry.event_time) : "";
          const exit_time = pair.exit ? formatHMS(pair.exit.event_time) : "";

          // computeFlags דורש entry — זוג יתום (יציאה בלי כניסה) מטופל כ"חסר"
          let status = "חסר";
          let statusCode = "absent";
          let arrived_on_time = "";
          let stayed_to_end = "";
          let duration = "—";
          if (pair.entry) {
            const flags = computeFlags([pair], seder.start_time, seder.end_time);
            status = EXPORT_STATUS_LABELS[flags.status] ?? "חסר";
            statusCode = flags.status;
            arrived_on_time = formatFlag(flags.arrived_on_time);
            stayed_to_end = formatFlag(flags.stayed_to_end);
            duration = formatDuration(flags.total_seconds);
          }

          // יציאה אוטומטית — סימון בסטטוס (source_method='auto' של אירוע היציאה)
          const autoExit = pair.exit?.source_method === "auto";
          if (autoExit) {
            status = `${status} - יציאה אוטומטית`;
          }

          const sortKey = pair.entry
            ? eventTimeToSeconds(pair.entry.event_time)
            : pair.exit
              ? eventTimeToSeconds(pair.exit.event_time)
              : 0;

          dayRows.push({
            sortKey,
            row: {
              date,
              name,
              status,
              arrived_on_time,
              stayed_to_end,
              entry_time,
              exit_time,
              duration,
              note: pairNote(pair),
              bonuses,
              avreich_id: data.avreich_id,
              personal_code: data.personal_code,
              row_kind: "attendance",
              status_code: statusCode,
              auto_exit: autoExit,
            },
          });
        }

        // "חסר" רק אם אין לא אונס וגם לא נוכחות
        if (!dayRows.length) {
          dayRows.push({
            sortKey: 0,
            row: {
              date,
              name,
              status: "חסר",
              arrived_on_time: "",
              stayed_to_end: "",
              entry_time: "",
              exit_time: "",
              duration: "—",
              note: "",
              bonuses,
              avreich_id: data.avreich_id,
              personal_code: data.personal_code,
              row_kind: "absent",
              status_code: "absent",
              auto_exit: false,
            },
          });
        }

        // מיון קטעי-הזמן של היום לפי זמן-התחלה, ואז הוספה לתוצאה.
        // ערכי הבונוס זהים לכל שורות אותו אברך/יום — מוצגים רק בשורה הראשונה
        // (בציר-הזמן) כדי למנוע כפילות ויזואלית באקסל; שאר השורות מקבלות תאים ריקים.
        dayRows.sort((a, b) => a.sortKey - b.sortKey);
        dayRows.forEach((dr, idx) => {
          if (idx > 0) dr.row.bonuses = emptyBonusCells;
          rows.push(dr.row);
        });
      }
    }

    return {
      seder_name: seder.name,
      from,
      to,
      bonus_columns: bonusColumns,
      rows,
    };
  } catch (error) {
    rethrowAsAppError(error);
  }
}

/**
 * בדיקת חפיפה של זוג חדש מול זוגות קיימים, תוך החרגה אופציונלית של זוג לפי entry_id.
 * זוג פתוח (בלי exit) נחשב תפוס עד `sederEndSec`.
 * `<=` / `>=` — אסור גם להיות צמוד בקצוות.
 */
function checkOverlap(existingPairs, newStart, newEnd, sederEndSec, ignoreEntryId) {
  for (const pair of existingPairs) {
    if (!pair.entry) continue;
    if (ignoreEntryId !== undefined && pair.entry.id === ignoreEntryId) continue;

    const pairStart = eventTimeToSeconds(pair.entry.event_time);
    const pairEnd = pair.exit
      ? eventTimeToSeconds(pair.exit.event_time)
      : sederEndSec;

    const checkEnd = newEnd ?? sederEndSec;

    if (newStart <= pairEnd && checkEnd >= pairStart) {
      throw new AppError({
        statusCode: 409,
        code: "OVERLAP_ERROR",
        message: "הזמנים חופפים עם כניסה/יציאה קיימת",
        fields: { entry_time: "הזמנים חופפים עם כניסה/יציאה קיימת" },
      });
    }
  }
}

/**
 * בדיקת חפיפה של זוג כניסה/יציאה מול תקופות אונס.
 * כל תקופת אונס תופסת את הטווח שלה - כולל rejected (נדחה נשאר "חסר" לצורכי
 * סטטוס/סיכום/תזכורות, אך תופס משבצת-זמן לצורכי חפיפה ומניעת דיווח-כפול).
 */
async function checkAttendanceOnesOverlap(avreichId, sederId, date, entrySec, exitSec, sederEndSec) {
  const onesPeriods = await attendanceRepo.findOnesPeriodsForKey(avreichId, sederId, date);

  const checkEnd = exitSec ?? sederEndSec;
  for (const p of onesPeriods) {
    const pFrom = timeToSeconds(p.absent_from);
    const pTo = timeToSeconds(p.absent_to);
    if (entrySec <= pTo && checkEnd >= pFrom) {
      throw new AppError({
        statusCode: 409,
        code: "ONES_OVERLAPS_ATTENDANCE",
        message: "האונס שכבר דווח חופף לזמן הזה",
        fields: { entry_time: "הזמן חופף לתקופת אונס מדווחת" },
      });
    }
  }
}

export async function addPair(
  { avreich_id, seder_id, date, entry_time, exit_time, note, entry_note },
  userId,
) {
  try {
    const entryNote = entry_note?.trim() || null;

    if (!avreich_id || !seder_id || !date || !entry_time) {
      throw new AppError({
        statusCode: 400,
        code: "VALIDATION_ERROR",
        message: "חסרים שדות חובה",
      });
    }

    const seder = await attendanceRepo.findSederById(seder_id);
    if (!seder) {
      throw new AppError({
        statusCode: 404,
        code: "SEDER_NOT_FOUND",
        message: "סדר לא נמצא",
      });
    }

    const assigned = await attendanceRepo.isAvreichAssigned(
      avreich_id,
      seder_id,
      date,
    );
    if (!assigned) {
      throw new AppError({
        statusCode: 400,
        code: "VALIDATION_ERROR",
        message: "האברך לא משויך לסדר הזה בתאריך זה",
      });
    }

    // האברך חייב היה להיות פעיל בכולל בתאריך הדיווח (יכול להיות רטרואקטיבי
    // לתקופה שבה היה פעיל, אך לא מחוץ לתקופות הפעילות)
    await avreichService.assertActiveOnDate(avreich_id, date);

    const normEntry = normalizeTime(entry_time);
    const normExit = exit_time ? normalizeTime(exit_time) : null;

    const sederStartSec = timeToSeconds(seder.start_time);
    const sederEndSec = timeToSeconds(seder.end_time);
    const entrySec = timeToSeconds(normEntry);

    if (entrySec < sederStartSec) {
      throw new AppError({
        statusCode: 400,
        code: "VALIDATION_ERROR",
        message: "שעת כניסה לא תקינה",
        fields: { entry_time: "שעת כניסה חייבת להיות אחרי תחילת הסדר" },
      });
    }

    let exitSec = null;
    if (normExit) {
      exitSec = timeToSeconds(normExit);

      if (exitSec > sederEndSec) {
        throw new AppError({
          statusCode: 400,
          code: "VALIDATION_ERROR",
          message: "שעת יציאה לא תקינה",
          fields: { exit_time: "שעת יציאה חייבת להיות לפני סוף הסדר" },
        });
      }

      if (entrySec >= exitSec) {
        throw new AppError({
          statusCode: 400,
          code: "VALIDATION_ERROR",
          message: "שעת כניסה חייבת להיות לפני שעת היציאה",
          fields: { entry_time: "שעת כניסה חייבת להיות לפני שעת היציאה" },
        });
      }
    }

    const entryDatetime = `${date} ${normEntry}`;
    const exitDatetime = normExit ? `${date} ${normExit}` : null;

    const session = await attendanceRepo.findSessionByKey(
      avreich_id,
      seder_id,
      date,
    );

    if (session) {
      const existingEvents = await attendanceRepo.findEventsBySessionId(session.id);
      const existingPairs = pairEvents(existingEvents);

      // בדיקת חפיפה עם זוגות קיימים
      checkOverlap(existingPairs, entrySec, exitSec, sederEndSec);

      // בדיקת חפיפה עם תקופות אונס פעילות
      await checkAttendanceOnesOverlap(avreich_id, seder_id, date, entrySec, exitSec, sederEndSec);

      await attendanceRepo.addEventsToSession(
        session.id,
        userId,
        entryDatetime,
        exitDatetime,
        entryNote,
      );

      return { session_id: session.id };
    }

    // בדיקת חפיפה עם תקופות אונס פעילות (session חדש — אין זוגות קיימים לבדוק)
    await checkAttendanceOnesOverlap(avreich_id, seder_id, date, entrySec, exitSec, sederEndSec);

    const sessionId = await attendanceRepo.createSessionWithEvents(
      avreich_id,
      seder_id,
      date,
      note,
      userId,
      entryDatetime,
      exitDatetime,
      entryNote,
    );

    return { session_id: sessionId };
  } catch (error) {
    rethrowAsAppError(error);
  }
}

/**
 * "YYYY-MM-DD" מ-DATE column. עם dateStrings ב-mysql2 הקלט הוא כבר מחרוזת בפורמט הזה.
 * fallback ל-Intl Asia/Jerusalem במקרה ש-Date object עדיין מגיע (למשל מקלט אחר).
 */
function formatDateLocal(d) {
  if (typeof d === "string" && d.length >= 10) return d.slice(0, 10);
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jerusalem",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(d instanceof Date ? d : new Date(d));
  const get = (t) => parts.find((p) => p.type === t)?.value ?? "00";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/**
 * עדכון זוג כניסה/יציאה לפי entry_id.
 * Body: { entry_time: "HH:MM" | "HH:MM:SS", exit_time?: "HH:MM" | "HH:MM:SS" }
 * - אם `exit_time` חסר/null: ה-exit הקיים (אם יש) יימחק והזוג ייהפך לפתוח.
 * - מחזיר { session_id }.
 */
export async function updatePair(entryId, { entry_time, exit_time, entry_note }, userId) {
  try {
    const entryNote = entry_note?.trim() || null;

    if (!entry_time) {
      throw new AppError({
        statusCode: 400,
        code: "VALIDATION_ERROR",
        message: "חסרים שדות חובה",
        fields: { entry_time: "שעת כניסה היא שדה חובה" },
      });
    }

    const entryEvent = await attendanceRepo.findEntryEventById(entryId);
    if (!entryEvent) {
      throw new AppError({
        statusCode: 404,
        code: "NOT_FOUND",
        message: "אירוע הכניסה לא נמצא",
      });
    }

    const seder = await attendanceRepo.findSederById(entryEvent.seder_id);
    if (!seder) {
      throw new AppError({
        statusCode: 404,
        code: "SEDER_NOT_FOUND",
        message: "סדר לא נמצא",
      });
    }

    const normEntry = normalizeTime(entry_time);
    const normExit = exit_time ? normalizeTime(exit_time) : null;

    const sederStartSec = timeToSeconds(seder.start_time);
    const sederEndSec = timeToSeconds(seder.end_time);
    const newEntrySec = timeToSeconds(normEntry);

    if (newEntrySec < sederStartSec) {
      throw new AppError({
        statusCode: 400,
        code: "VALIDATION_ERROR",
        message: "שעת כניסה לא תקינה",
        fields: { entry_time: "שעת כניסה חייבת להיות אחרי תחילת הסדר" },
      });
    }

    let newExitSec = null;
    if (normExit) {
      newExitSec = timeToSeconds(normExit);
      if (newExitSec > sederEndSec) {
        throw new AppError({
          statusCode: 400,
          code: "VALIDATION_ERROR",
          message: "שעת יציאה לא תקינה",
          fields: { exit_time: "שעת יציאה חייבת להיות לפני סוף הסדר" },
        });
      }
      if (newEntrySec >= newExitSec) {
        throw new AppError({
          statusCode: 400,
          code: "VALIDATION_ERROR",
          message: "שעת כניסה חייבת להיות לפני שעת היציאה",
          fields: { entry_time: "שעת כניסה חייבת להיות לפני שעת היציאה" },
        });
      }
    }

    const existingExit = await attendanceRepo.findFollowingExit(
      entryEvent.session_id,
      entryEvent.entry_time,
    );

    const allEvents = await attendanceRepo.findEventsBySessionId(
      entryEvent.session_id,
    );

    const existingPairs = pairEvents(allEvents);
    checkOverlap(existingPairs, newEntrySec, newExitSec, sederEndSec, entryEvent.entry_id);

    const dateStr = formatDateLocal(entryEvent.session_date);

    // בדיקת חפיפה עם תקופות אונס פעילות
    await checkAttendanceOnesOverlap(
      entryEvent.avreich_id,
      entryEvent.seder_id,
      dateStr,
      newEntrySec,
      newExitSec,
      sederEndSec,
    );

    const newEntryDatetime = `${dateStr} ${normEntry}`;
    const newExitDatetime = normExit ? `${dateStr} ${normExit}` : null;

    await attendanceRepo.updatePairEvents(
      entryEvent.entry_id,
      existingExit?.id ?? null,
      entryEvent.session_id,
      newEntryDatetime,
      newExitDatetime,
      userId,
      entryNote,
    );

    return { session_id: entryEvent.session_id };
  } catch (error) {
    rethrowAsAppError(error);
  }
}

/**
 * מחיקת זוג כניסה/יציאה לפי entry_id. אם קיים exit צמוד — נמחק יחד.
 * לא מוחק את ה-attendance_session גם אם זה היה הזוג היחיד.
 * מחזיר { session_id }.
 */
export async function deletePair(entryId) {
  try {
    const entryEvent = await attendanceRepo.findEntryEventById(entryId);
    if (!entryEvent) {
      throw new AppError({
        statusCode: 404,
        code: "NOT_FOUND",
        message: "אירוע הכניסה לא נמצא",
      });
    }

    const existingExit = await attendanceRepo.findFollowingExit(
      entryEvent.session_id,
      entryEvent.entry_time,
    );

    await attendanceRepo.deletePairEvents(
      entryEvent.entry_id,
      existingExit?.id ?? null,
    );

    return { session_id: entryEvent.session_id };
  } catch (error) {
    rethrowAsAppError(error);
  }
}

/**
 * דיווח תקופת אונס חדשה (מנהל).
 * regular: השרת שותל absent_from/to מהסדר — מתעלם מקלט הקליינט.
 * partial: normalizeTime על absent_from/absent_to שהקליינט שולח.
 */
export async function reportOnes(
  { avreich_id, seder_id, date, ones_type, absent_from, absent_to, reason },
  userId,
) {
  try {
    if (!avreich_id || !seder_id || !date || !ones_type) {
      throw new AppError({
        statusCode: 400,
        code: "VALIDATION_ERROR",
        message: "חסרים שדות חובה",
      });
    }

    if (!["regular", "partial"].includes(ones_type)) {
      throw new AppError({
        statusCode: 400,
        code: "VALIDATION_ERROR",
        message: "ones_type לא תקין",
        fields: { ones_type: 'חייב להיות "regular" או "partial"' },
      });
    }

    const seder = await attendanceRepo.findSederById(seder_id);
    if (!seder) {
      throw new AppError({
        statusCode: 404,
        code: "SEDER_NOT_FOUND",
        message: "סדר לא נמצא",
      });
    }

    const assigned = await attendanceRepo.isAvreichAssigned(avreich_id, seder_id, date);
    if (!assigned) {
      throw new AppError({
        statusCode: 400,
        code: "VALIDATION_ERROR",
        message: "האברך לא משויך לסדר הזה בתאריך זה",
      });
    }

    // אכיפת תקופת פעילות — דיווח אונס רטרואקטיבי מותר רק לתקופה שבה האברך היה פעיל
    await avreichService.assertActiveOnDate(avreich_id, date);

    let resolvedFrom;
    let resolvedTo;

    if (ones_type === "regular") {
      // regular תמיד תופס את כל הסדר
      resolvedFrom = seder.start_time;
      resolvedTo = seder.end_time;
    } else {
      // partial — חייב שדות זמן מהקליינט
      if (!absent_from || !absent_to) {
        throw new AppError({
          statusCode: 400,
          code: "VALIDATION_ERROR",
          message: "אונס חלקי דורש שעת התחלה וסיום",
          fields: {
            absent_from: !absent_from ? "שדה חובה" : undefined,
            absent_to: !absent_to ? "שדה חובה" : undefined,
          },
        });
      }
      resolvedFrom = normalizeTime(absent_from);
      resolvedTo = normalizeTime(absent_to);
    }

    await assertOnesInvariants({
      avreichId: avreich_id,
      sederId: seder_id,
      date,
      ones_type,
      absent_from: resolvedFrom,
      absent_to: resolvedTo,
      seder,
    });

    const id = await attendanceRepo.createOnes({
      avreichId: avreich_id,
      sederId: seder_id,
      date,
      onesType: ones_type,
      absentFrom: resolvedFrom,
      absentTo: resolvedTo,
      reason: reason ?? null,
      sourceMethod: "manual",
      authorizedPhoneId: null,
      reportedBy: userId ?? null,
      updatedBy: userId ?? null,
    });

    return { id };
  } catch (error) {
    rethrowAsAppError(error);
  }
}

/**
 * עדכון תקופת אונס קיימת.
 * merge logic: שינוי data (ones_type/absent_from/absent_to/reason) → reset ל-pending.
 * אם גם status נשלח — override ה-reset (אישור/דחייה + עריכה בפעולה אחת).
 */
export async function updateOnesPeriod(id, patch, userId) {
  try {
    const period = await attendanceRepo.findOnesById(id);
    if (!period) {
      throw new AppError({
        statusCode: 404,
        code: "NOT_FOUND",
        message: "תקופת האונס לא נמצאה",
      });
    }

    if (patch.status !== undefined && !["approved", "rejected"].includes(patch.status)) {
      throw new AppError({
        statusCode: 400,
        code: "INVALID_STATUS",
        message: 'סטטוס לא תקין — חייב להיות "approved" או "rejected"',
        fields: { status: "ערך לא חוקי" },
      });
    }

    // נרמול שדות זמן בפאטץ' לפני ההשוואה — מונע false-positive ב-dataChanged
    // כאשר הקליינט שולח "09:00" ו-DB מחזיר "09:00:00"
    const normalizedPatch = { ...patch };
    if (normalizedPatch.absent_from !== undefined) {
      normalizedPatch.absent_from = normalizeTime(normalizedPatch.absent_from);
    }
    if (normalizedPatch.absent_to !== undefined) {
      normalizedPatch.absent_to = normalizeTime(normalizedPatch.absent_to);
    }

    const dataKeys = ["ones_type", "absent_from", "absent_to", "reason"];
    const dataChanged = dataKeys.some(
      (k) => normalizedPatch[k] !== undefined && normalizedPatch[k] !== period[k],
    );

    // Fetch seder פעם אחת — רק אם יש שינוי data
    let seder = null;
    if (dataChanged) {
      seder = await attendanceRepo.findSederById(period.seder_id);
    }

    // מיזוג: start מה-period המלא, apply patch מנורמל
    const next = { ...period, ...normalizedPatch };

    // regular → שעות אוטומטיות מהסדר (מחליף כל קלט)
    if (next.ones_type === "regular" && dataChanged) {
      next.absent_from = seder.start_time;
      next.absent_to = seder.end_time;
    }

    // Status logic: data resets → explicit status overrides
    if (dataChanged) {
      next.status = "pending";
      next.reviewed_by = null;
      next.reviewed_at = null;
    }
    if (patch.status !== undefined) {
      next.status = patch.status;
      next.reviewed_by = userId ?? null;
      next.reviewed_at = new Date(); // TIMESTAMP — JS Date תקין ל-mysql2
    }
    if (patch.form_submitted !== undefined) {
      next.form_submitted = patch.form_submitted ? 1 : 0;
    }
    next.updated_by = userId ?? null;

    // re-run invariants רק אם data שינה
    if (dataChanged) {
      await assertOnesInvariants({
        avreichId: period.avreich_id,
        sederId: period.seder_id,
        date: period.ones_date,
        ones_type: next.ones_type,
        absent_from: next.absent_from,
        absent_to: next.absent_to,
        seder,
        excludeOnesId: id,
      });
    }

    await attendanceRepo.updateOnesById(id, next);
  } catch (error) {
    rethrowAsAppError(error);
  }
}

/**
 * מחיקת תקופת אונס לפי id.
 * מחזיר 404 אם לא קיים — המזהה ב-URL מציין כוונה ספציפית.
 */
export async function deleteOnesPeriod(id) {
  try {
    const period = await attendanceRepo.findOnesById(id);
    if (!period) {
      throw new AppError({
        statusCode: 404,
        code: "NOT_FOUND",
        message: "תקופת האונס לא נמצאה",
      });
    }
    await attendanceRepo.deleteOnesById(id);
  } catch (error) {
    rethrowAsAppError(error);
  }
}

/** האם טלפון מורשה שימש בדיווחי נוכחות (service-to-service). */
export async function existsByAuthorizedPhone(phoneId) {
  try {
    return await attendanceRepo.existsByAuthorizedPhone(phoneId);
  } catch (error) {
    rethrowAsAppError(error);
  }
}
