import { ACTIVITY_DAYS_COPY } from '../constants/activityDaysCopy'
import { WEEK_DAY_LABEL, WEEK_DAY_ORDER } from '../constants/calendarStatus'
import type {
  ActivityDaysChange,
  PatternDays,
  PatternDaysDiff,
  PatternWriteDecision,
  SederDaysMap,
  SederPatternGroup,
  SederPatternRow,
  WeekDayKey,
} from '../types/calendar.type'
import { FALLBACK_PATTERN_DAYS, toPatternDays } from './calendarHelpers'
import { addDaysISO, timeToSeconds } from './time'

function diffPatternDays(
  base: PatternDays,
  next: PatternDays,
): PatternDaysDiff {
  const added: WeekDayKey[] = []
  const removed: WeekDayKey[] = []
  for (const key of WEEK_DAY_ORDER) {
    if (!base[key] && next[key]) added.push(key)
    else if (base[key] && !next[key]) removed.push(key)
  }
  return { added, removed }
}

/** האם שתי מפות-ימים זהות בשבעת הימים. */
export function patternDaysEqual(a: PatternDays, b: PatternDays): boolean {
  return WEEK_DAY_ORDER.every((key) => a[key] === b[key])
}

/** השורה עם effective_from המקסימלי. לא מסתמכים על סדר המיון של השרת. */
export function selectLatestPatternRow(
  history: SederPatternRow[],
): SederPatternRow | null {
  let latest: SederPatternRow | null = null
  for (const row of history) {
    if (!latest || row.effective_from > latest.effective_from) latest = row
  }
  return latest
}

/** הימים שהמסכים מציגים: השורה האחרונה של הסדר, או ברירת-המחדל כשאין שורה. מקור-אמת יחיד לדף הסדר ולכרטיסים. */
export function selectCurrentDays(
  group: SederPatternGroup | null,
): PatternDays {
  const latest = group ? selectLatestPatternRow(group.history) : null
  return latest ? toPatternDays(latest) : FALLBACK_PATTERN_DAYS
}

export function buildSederDaysMap(groups: SederPatternGroup[]): SederDaysMap {
  return new Map(groups.map((g) => [g.seder_id, selectCurrentDays(g)]))
}

/** צהריים UTC = תמיד אותו יום בישראל (UTC+2/+3). */
export function weekDayKeyOf(dateISO: string): WeekDayKey {
  return WEEK_DAY_ORDER[new Date(`${dateISO}T12:00:00Z`).getUTCDay()]
}

export function hasSederStarted(
  startTime: string | undefined,
  nowSeconds: number,
): boolean {
  if (startTime === undefined) return false
  return timeToSeconds(startTime) <= nowSeconds
}

export function selectPendingDayKey(args: {
  latest: SederPatternRow | null
  effective: SederPatternRow | null
  today: string
}): WeekDayKey | null {
  const { latest, effective, today } = args
  if (!latest || latest.effective_from <= today) return null
  const todayKey = weekDayKeyOf(today)
  const latestDays = toPatternDays(latest)
  const baseline = effective ? toPatternDays(effective) : FALLBACK_PATTERN_DAYS
  if (latestDays[todayKey] === baseline[todayKey]) return null
  return todayKey
}

export function formatPendingDayNote(day: WeekDayKey): string {
  return `השינוי ליום ${WEEK_DAY_LABEL[day]} - משבוע הבא`
}

function formatDayPhrase(days: WeekDayKey[]): string {
  const labels = days.map((key) => WEEK_DAY_LABEL[key]).join(', ')
  return days.length === 1 ? `יום ${labels}` : `ימים ${labels}`
}

export function describeDaysChange(args: {
  current: PatternDays
  chosen: PatternDays
  todayKey: WeekDayKey
  started: boolean
}): ActivityDaysChange {
  const { current, chosen, todayKey, started } = args
  const diff = diffPatternDays(current, chosen)
  if (diff.added.length === 0 && diff.removed.length === 0) {
    return { lines: [], nextWeek: false }
  }

  const todayDeferred =
    started &&
    (diff.added.includes(todayKey) || diff.removed.includes(todayKey))
  const others: PatternDaysDiff = todayDeferred
    ? {
        added: diff.added.filter((key) => key !== todayKey),
        removed: diff.removed.filter((key) => key !== todayKey),
      }
    : diff

  const lines: string[] = []
  if (others.added.length > 0 && others.removed.length === 0) {
    lines.push(`מהיום הסדר יתקיים גם ב${formatDayPhrase(others.added)}.`)
  } else if (others.added.length === 0 && others.removed.length > 0) {
    lines.push(`מהיום הסדר לא יתקיים עוד ב${formatDayPhrase(others.removed)}.`)
  } else if (others.added.length > 0 && others.removed.length > 0) {
    lines.push(
      `מהיום הסדר יתקיים גם ב${formatDayPhrase(others.added)} ולא יתקיים עוד ב${formatDayPhrase(others.removed)}.`,
    )
  }

  if (todayDeferred) {
    const label = WEEK_DAY_LABEL[todayKey]
    if (diff.removed.includes(todayKey)) {
      lines.push(
        `משבוע הבא הסדר לא יתקיים עוד ביום ${label} - היום הסדר כבר התחיל.`,
      )
    } else {
      lines.push(
        `משבוע הבא הסדר יתקיים גם ביום ${label} - היום הסדר כבר התחיל.`,
      )
    }
  }

  if (WEEK_DAY_ORDER.every((key) => !chosen[key])) {
    lines.push(ACTIVITY_DAYS_COPY.modal.allDaysOff)
  }

  return { lines, nextWeek: todayDeferred }
}

export function resolvePatternWrite(args: {
  latest: SederPatternRow | null
  today: string
  deferToTomorrow: boolean
}): PatternWriteDecision {
  const { latest, today, deferToTomorrow } = args
  const tomorrow = addDaysISO(today, 1)
  const target = deferToTomorrow ? tomorrow : today

  // PUT על שורת-מחר בולע גם ימים שאינם היום: לכל יום-שבוע שאינו היום אין הבדל בין תחולה מהיום לתחולה למחר - רק יום-השבוע של היום מרגיש את ההבדל, וזה בדיוק המקרה המוגן. האינווריאנט: ה-UI כותב אך ורק שורות מתוארכות היום או מחר, ולכן שורה עתידית קיימת היא בהכרח שורת-מחר; שורה מאוחרת יותר היא נתון זר ולא מקרה שהענף הזה מתוכנן לו.
  if (latest && latest.effective_from > today) {
    return { kind: 'put', id: latest.id }
  }
  if (latest && latest.effective_from === today) {
    return target === today
      ? { kind: 'put', id: latest.id }
      : { kind: 'post', effective_from: tomorrow }
  }
  return { kind: 'post', effective_from: target }
}
