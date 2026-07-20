const DAY_KEYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

/**
 * כל התאריכים בטווח [from, to] (inclusive) כ-"YYYY-MM-DD". UTC midnight +
 * setUTCDate — ללא תלות ב-TZ של ה-OS (עקבי עם כלל time-handling).
 */
function datesInRange(from, to) {
  const dates = [];
  let cur = from;
  while (cur <= to) {
    dates.push(cur);
    const d = new Date(`${cur}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + 1);
    cur = d.toISOString().slice(0, 10);
  }
  return dates;
}

/** יום-בשבוע (0=א'...6=ש') מתאריך "YYYY-MM-DD", ב-UTC טהור - עמיד ל-TZ. */
function dayOfWeek(date) {
  return new Date(`${date}T00:00:00Z`).getUTCDay();
}

/** התקופה החופפת ל-date מבין periods (כבר מסוננות לטווח הקריאה), או null. */
function findPeriodForDate(date, periods) {
  return periods.find((p) => p.start_date <= date && p.end_date >= date) ?? null;
}

function toPeriodView(period) {
  return period ? { id: period.id, name: period.name, period_type: period.period_type } : null;
}

/**
 * מצב-היום הבסיסי (ללא סדרים): override-יום גובר על סוג התקופה; יום ללא תקופה
 * וללא override = "undefined". ה-period המוצג הוא התקופה החופפת בפועל בכל מקרה
 * (גם כש-day_type הוגדר ידנית) - כדי לתמוך ב"יום לימוד בתוך בין-הזמנים" וכדומה
 * (היררכיה: הגדרה ידנית על תאריך גוברת על day_type בלבד, לא על זהות התקופה).
 */
function resolveDayState(date, dayOverridesByDate, periods) {
  const period = findPeriodForDate(date, periods);
  const override = dayOverridesByDate.get(date);

  if (override) {
    return {
      period: toPeriodView(period),
      day_type: override.day_type,
      day_type_source: "override",
      reason: override.reason ?? null,
    };
  }

  if (!period) {
    return { period: null, day_type: "undefined", day_type_source: "default", reason: null };
  }

  return {
    period: toPeriodView(period),
    day_type: period.period_type === "zman" ? "learning" : "no_learning",
    day_type_source: "default",
    reason: null,
  };
}

/** שורת התבנית האפקטיבית לסדר ב-date: הראשונה (rows ממוינות DESC) עם effective_from <= date. */
function findEffectivePattern(date, sederPatternRows) {
  return sederPatternRows.find((row) => row.effective_from <= date) ?? null;
}

/**
 * הכרעת מצב-סדר ליום-לימוד בודד. מחזיר רשומת sedarim[] או null אם הסדר לא פועל
 * ואין לו override כלל - סדר כזה לא נכלל בתשובה.
 */
function resolveSederForDay(date, dow, seder, patternRowsBySeder, sederOverridesByKey) {
  const sederPatternRows = patternRowsBySeder.get(seder.id) ?? [];
  const effectivePattern = findEffectivePattern(date, sederPatternRows);
  const inPattern = effectivePattern
    ? Boolean(effectivePattern[DAY_KEYS[dow]])
    : dow <= 4; // fallback א'-ה' לסדר בלי שורת תבנית אפקטיבית כלל
  const override = sederOverridesByKey.get(`${date}:${seder.id}`) ?? null;

  if (override?.is_canceled) {
    return { seder_id: seder.id, operates: false, source: "canceled", note: override.note ?? null };
  }

  if (override && override.start_time != null) {
    return {
      seder_id: seder.id,
      operates: true,
      start_time: override.start_time,
      end_time: override.end_time,
      source: inPattern ? "override" : "off_pattern",
      note: override.note ?? null,
    };
  }

  if (inPattern) {
    return {
      seder_id: seder.id,
      operates: true,
      start_time: seder.start_time,
      end_time: seder.end_time,
      source: effectivePattern ? "pattern" : "fallback",
      note: override?.note ?? null,
    };
  }

  return null;
}

/** מערך sedarim[] ליום-לימוד: לכל סדר פעיל ההכרעה שלו; סדרים לא-נכללים מסוננים. */
function buildSedarimForDay(date, sedarim, patternRowsBySeder, sederOverridesByKey) {
  const dow = dayOfWeek(date);
  return sedarim
    .map((seder) => resolveSederForDay(date, dow, seder, patternRowsBySeder, sederOverridesByKey))
    .filter((entry) => entry !== null);
}

/**
 * טהור לחלוטין, אפס I/O: מכריע לכל תאריך בטווח [from, to] (inclusive) את מצב-היום,
 * התקופה בשם, ולכל סדר פעיל - האם פועל, באילו שעות, ומקור ההכרעה.
 * ראו חוזה התגובה של GET /api/calendar/days (docs/features/takanon-m1-calendar.md).
 *
 * @param {object} input
 * @param {string} input.from "YYYY-MM-DD"
 * @param {string} input.to "YYYY-MM-DD"
 * @param {Array<{id:number,name:string,period_type:'zman'|'bein_hazmanim',start_date:string,end_date:string}>} input.periods
 *   שורות calendar_periods שחופפות לטווח
 * @param {Array<{seder_id:number,effective_from:string,sun:number,mon:number,tue:number,wed:number,thu:number,fri:number,sat:number}>} input.patternRows
 *   שורות seder_activity_patterns של הסדרים הפעילים, ממוינות (seder_id ASC, effective_from DESC)
 * @param {Array<{date:string,day_type:'learning'|'no_learning',reason:string|null}>} input.dayOverrides
 *   שורות calendar_day_overrides בטווח
 * @param {Array<{date:string,seder_id:number,is_canceled:number,start_time:string|null,end_time:string|null,note:string|null}>} input.sederOverrides
 *   שורות calendar_seder_overrides בטווח
 * @param {Array<{id:number,name:string,start_time:string,end_time:string}>} input.sedarim
 *   הסדרים הפעילים
 * @returns {Array<object>} days[]
 */
export function resolveDays({ from, to, periods, patternRows, dayOverrides, sederOverrides, sedarim }) {
  const dayOverridesByDate = new Map(dayOverrides.map((o) => [o.date, o]));
  const sederOverridesByKey = new Map(sederOverrides.map((o) => [`${o.date}:${o.seder_id}`, o]));

  const patternRowsBySeder = new Map();
  for (const row of patternRows) {
    if (!patternRowsBySeder.has(row.seder_id)) {
      patternRowsBySeder.set(row.seder_id, []);
    }
    patternRowsBySeder.get(row.seder_id).push(row);
  }

  return datesInRange(from, to).map((date) => {
    const dayState = resolveDayState(date, dayOverridesByDate, periods);
    const sedarimForDay =
      dayState.day_type === "learning"
        ? buildSedarimForDay(date, sedarim, patternRowsBySeder, sederOverridesByKey)
        : [];
    return { date, ...dayState, sedarim: sedarimForDay };
  });
}
