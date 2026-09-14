const ISRAEL_TZ = 'Asia/Jerusalem'

/**
 * מנרמל ערך זמן ל-`HH:MM:SS` בשעון ישראל.
 * תומך בשלושה פורמטים שמגיעים מהשרת:
 * - ISO Z ("2026-04-28T06:00:30.000Z") — TIMESTAMP. Intl + Asia/Jerusalem (לא תלוי דפדפן).
 * - DATETIME ("2026-04-26 09:30:00") — wall-clock ישראל מ-mysql2 dateStrings. חיתוך טקסטואלי.
 * - TIME ("09:00:30" / "09:00") — חיתוך + padding לשניות.
 * - ריק נשאר ריק.
 */
export function formatHMS(time: string): string {
  if (!time) return time
  if (time.includes('T')) {
    const d = new Date(time)
    if (!Number.isNaN(d.getTime())) {
      const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: ISRAEL_TZ,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      }).formatToParts(d)
      const get = (t: string) =>
        parts.find((p) => p.type === t)?.value ?? '00'
      const hh = get('hour') === '24' ? '00' : get('hour')
      return `${hh}:${get('minute')}:${get('second')}`
    }
  }
  if (time.length >= 19 && time[10] === ' ') {
    return time.slice(11, 19)
  }
  const parts = time.split(':')
  if (parts.length < 2) return time
  const hh = parts[0].padStart(2, '0')
  const mm = parts[1].padStart(2, '0')
  const ss = (parts[2] ?? '00').padStart(2, '0')
  return `${hh}:${mm}:${ss}`
}

/** כמו formatHMS אך ללא שניות — `HH:MM`. לתצוגת שעות סדר. */
export function formatHM(time: string): string {
  if (!time) return time
  return formatHMS(time).slice(0, 5)
}

/**
 * שניות מאז חצות בשעון ישראל. מנרמל דרך formatHMS (תומך ISO-Z / DATETIME / TIME),
 * ולכן עמיד-TZ ו-DST. מקביל ל-timeToSeconds בשרת אך לא תלוי בשעון ה-OS.
 */
export function timeToSeconds(time: string): number {
  const [h, m, s] = formatHMS(time).split(':').map(Number)
  return h * 3600 + m * 60 + (s || 0)
}

/**
 * שניות מאז חצות בשעון ישראל, נכון לעכשיו. עמיד DST/דפדפן
 * (מקביל ל-currentSecondsInIsrael בשרת) — formatHMS ממיר את ה-ISO-Z לשעון ישראל.
 */
export function currentSecondsInIsrael(): number {
  return timeToSeconds(new Date().toISOString())
}

/** תאריך היום ב-`YYYY-MM-DD` בשעון ישראל. עמיד ל-DST ולדפדפן בחו"ל. */
export function todayISO(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: ISRAEL_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date())
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '00'
  return `${get('year')}-${get('month')}-${get('day')}`
}

/** מוסיף `n` ימים לתאריך `YYYY-MM-DD` ומחזיר `YYYY-MM-DD`. חשבון UTC, ללא תלות ב-TZ. */
export function addDaysISO(dateStr: string, n: number): string {
  const d = new Date(`${dateStr}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

/** תאריך YYYY-MM-DD -> "יום ראשון, 20 ביולי 2026" בשעון ישראל. */
export function formatFullDateHe(dateStr: string): string {
  return new Intl.DateTimeFormat('he-IL', {
    timeZone: ISRAEL_TZ,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(`${dateStr}T12:00:00Z`))
}

/** תאריך `YYYY-MM-DD` → `DD/MM/YYYY`. null → `'—'`. */
export function formatDateHe(dateStr: string | null): string {
  if (!dateStr) return '—'
  const [y, m, d] = dateStr.split('-')
  return `${d}/${m}/${y}`
}

/** תאריך־שעה מ־ISO/תאריך לטקסט קצר בעברית בשעון ישראל. */
export function formatDateTimeHe(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleString('he-IL', {
    timeZone: ISRAEL_TZ,
    dateStyle: 'short',
    timeStyle: 'short',
  })
}

/** internal: `YYYY-MM-DD` מ-Date בשעון ישראל — כמו todayISO אך מקבל Date. */
function _toISOIsrael(d: Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: ISRAEL_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(d)
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '00'
  return `${get('year')}-${get('month')}-${get('day')}`
}

/**
 * מחזיר `YYYY-MM-DD` של תחילת השבוע (ראשון) שמכיל את `dateStr`.
 * קלט: תאריך ישראלי `YYYY-MM-DD`. פלט: שעון ישראל דרך Intl.
 */
export function getWeekStart(dateStr: string): string {
  const d = new Date(`${dateStr}T12:00:00Z`) // צהריים UTC = תמיד אותו יום בישראל
  const dow = d.getUTCDay() // 0=ראשון
  d.setUTCDate(d.getUTCDate() - dow)
  return _toISOIsrael(d)
}

/**
 * מחזיר מערך של 7 תאריכים (`YYYY-MM-DD`) מראשון עד שבת,
 * עבור השבוע שמכיל את `dateStr`.
 */
export function getWeekDates(dateStr: string): string[] {
  const start = new Date(`${getWeekStart(dateStr)}T12:00:00Z`)
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start)
    d.setUTCDate(start.getUTCDate() + i)
    return _toISOIsrael(d)
  })
}

/**
 * מחזיר את התאריך של יום ה' (חמישי) בשבוע הלוח (א'-ש') של weekDates.
 * משמש לדיווח בונוסים שבועיים — תמיד שולחים את החמישי כתאריך,
 * כדי שהשרת ייפול בעקביות ב-period הנכון (ראו normalizeToWeekThursday בשרת).
 *
 * @param weekDates מערך של 7 תאריכים [Sun..Sat] (פלט של getWeekDates)
 */
export function getReportDateForWeekly(weekDates: string[]): string {
  return weekDates[4] // ראשון=0, ב'=1, ג'=2, ד'=3, ה'=4
}

/**
 * מחזיר `{ from: 'YYYY-MM-DD', to: 'YYYY-MM-DD' }` עבור חודש שלם
 * שמכיל את `dateStr`. הכל UTC.
 */
export function getMonthRange(dateStr: string): { from: string; to: string } {
  const [year, month] = dateStr.split('-').map(Number)
  const from = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-01`
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate()
  const to = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`
  return { from, to }
}

const DAYS_HE_SHORT = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳']
const DAYS_HE_LONG = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת']

/** מחזיר שם יום קצר בעברית (`א׳`–`ש׳`) לתאריך `YYYY-MM-DD`. */
export function getHebrewDayShort(dateStr: string): string {
  // צהריים UTC = תמיד אותו יום בישראל (UTC+2/+3), בטוח לחישוב יום בשבוע
  const dow = new Date(`${dateStr}T12:00:00Z`).getUTCDay()
  return DAYS_HE_SHORT[dow]
}

/** מחזיר שם יום מלא בעברית (`ראשון`–`שבת`) לתאריך `YYYY-MM-DD`. בלי Intl. */
export function getHebrewDayLong(dateStr: string): string {
  const dow = new Date(`${dateStr}T12:00:00Z`).getUTCDay()
  return DAYS_HE_LONG[dow]
}

/** תאריך `YYYY-MM-DD` → `DD/MM`. חיתוך טקסטואלי, בלי `Date`. */
export function formatDayMonth(dateStr: string): string {
  const [, month, day] = dateStr.split('-')
  return `${day}/${month}`
}

/**
 * מחזיר תווית שבוע בעברית לפי from–to.
 * אם אותו חודש: "4–10 במאי 2026".
 * אם חוצה חודש: "28 אפר׳–4 במאי 2026".
 */
export function formatWeekLabel(from: string, to: string): string {
  const fmtDay = new Intl.DateTimeFormat('he-IL', {
    timeZone: ISRAEL_TZ,
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
  const fmtDayShort = new Intl.DateTimeFormat('he-IL', {
    timeZone: ISRAEL_TZ,
    day: 'numeric',
    month: 'short',
  })

  const dFrom = new Date(`${from}T12:00:00Z`)
  const dTo = new Date(`${to}T12:00:00Z`)

  const sameMonth =
    dFrom.getUTCFullYear() === dTo.getUTCFullYear() &&
    dFrom.getUTCMonth() === dTo.getUTCMonth()

  if (sameMonth) {
    const dayFrom = new Intl.DateTimeFormat('he-IL', { timeZone: ISRAEL_TZ, day: 'numeric' }).format(dFrom)
    const full = fmtDay.format(dTo)
    return `${dayFrom}–${full}`
  }

  return `${fmtDayShort.format(dFrom)}–${fmtDay.format(dTo)}`
}

/** מחזיר תווית חודש + שנה בעברית, לדוגמה "מאי 2026". */
export function formatMonthHeLabel(dateStr: string): string {
  return new Intl.DateTimeFormat('he-IL', {
    timeZone: ISRAEL_TZ,
    year: 'numeric',
    month: 'long',
  }).format(new Date(`${dateStr.slice(0, 7)}-01T12:00:00Z`))
}

/** שניות מאז חצות -> `HH:MM` (שעון-קיר). לתוויות ה-timeline. */
export function secondsToHM(seconds: number): string {
  const total = Math.max(0, Math.round(seconds / 60))
  const h = Math.floor(total / 60)
  const m = total % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

/** שניות מאז חצות -> `HH:MM:SS` (שעון-קיר). לערכי ברירת-מחדל בקלט time עם step=1. */
export function secondsToHMS(seconds: number): string {
  const total = Math.max(0, Math.round(seconds))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

/** מקבל שניות (whole) ומחזיר `h:mm:ss`. null → `'—'`. לתצוגה מדויקת (tooltip / ייצוא). */
export function formatDuration(seconds: number | null): string {
  if (seconds == null) return '-'
  const sign = seconds < 0 ? '-' : ''
  const abs = Math.abs(seconds)
  const h = Math.floor(abs / 3600)
  const m = Math.floor((abs % 3600) / 60)
  const s = abs % 60
  return `${sign}${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

/** יחיד/רבים בעברית ליחידת-זמן: 1 → `<one>`, אחרת `<n> <plural>`. */
function heUnit(n: number, one: string, plural: string): string {
  return n === 1 ? one : `${n} ${plural}`
}

/**
 * פורמט-משך נקי-לעין: מתחת לדקה מציג שניות בפועל, אחרת מעגל לדקה (30ש׳ כלפי מעלה)
 * ומציג מילולית - `2 שעות 15 דקות` / `12 דקות` / `35 שניות` (יחיד: `שעה אחת` וכו').
 * הערך המדויק שמור; זה לתצוגה בלבד. למדויק (tooltip) השתמש ב-formatDuration.
 */
export function formatDurationShort(seconds: number | null): string {
  if (seconds == null) return '-'
  const abs = Math.max(0, Math.round(seconds))
  if (abs < 60) return heUnit(abs, 'שנייה אחת', 'שניות')
  const totalMinutes = Math.round(abs / 60)
  const h = Math.floor(totalMinutes / 60)
  const m = totalMinutes % 60
  if (h === 0) return heUnit(m, 'דקה אחת', 'דקות')
  const hoursStr = heUnit(h, 'שעה אחת', 'שעות')
  return m === 0 ? hoursStr : `${hoursStr} ${heUnit(m, 'דקה אחת', 'דקות')}`
}
