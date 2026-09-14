import { WEEK_DAY_ORDER } from '../constants/calendarStatus'
import type {
  PatternDays,
  PatternDaysDiff,
  SederPatternRow,
  WeekDayKey,
} from '../types/calendar.type'
import { addDaysISO, formatDayMonth, getHebrewDayLong } from './time'

export function diffPatternDays(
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

/** המוקדמת מבין השורות העתידיות. לא מסתמכים על סדר המיון של השרת. */
export function selectPendingPatternRow(
  history: SederPatternRow[],
  today: string,
): SederPatternRow | null {
  let pending: SederPatternRow | null = null
  for (const row of history) {
    if (row.effective_from <= today) continue
    if (!pending || row.effective_from < pending.effective_from) {
      pending = row
    }
  }
  return pending
}

/** המופע הראשון של יום-השבוע `day` בתאריך `fromDate` או אחריו (כולל `fromDate` עצמו). */
export function firstOccurrenceOnOrAfter(
  day: WeekDayKey,
  fromDate: string,
): string {
  const target = WEEK_DAY_ORDER.indexOf(day)
  const current = new Date(`${fromDate}T12:00:00Z`).getUTCDay()
  return addDaysISO(fromDate, (target - current + 7) % 7)
}

/** המוקדם מבין המופעים הראשונים של הימים שהשתנו, החל מ-`fromDate`. null כשהדיף ריק. */
export function computeEffectiveFrom(
  diff: PatternDaysDiff,
  fromDate: string,
): string | null {
  const changed = [...diff.added, ...diff.removed]
  if (changed.length === 0) return null
  let earliest: string | null = null
  for (const day of changed) {
    const date = firstOccurrenceOnOrAfter(day, fromDate)
    if (earliest === null || date < earliest) earliest = date
  }
  return earliest
}

/** האם שתי מפות-ימים זהות בשבעת הימים. */
export function patternDaysEqual(a: PatternDays, b: PatternDays): boolean {
  return WEEK_DAY_ORDER.every((key) => a[key] === b[key])
}

export function formatFromDateLabel(date: string): string {
  return `מ-${formatDayMonth(date)}`
}

/** שורה אחת לכל יום שהשתנה, עם התאריך שבו הוא נכנס לתוקף בפועל. ממוין מהמוקדם למאוחר. */
export function formatChangeLines(
  effectiveFrom: string,
  diff: PatternDaysDiff,
): string[] {
  const items: { date: string; text: string }[] = []
  for (const day of diff.added) {
    const date = firstOccurrenceOnOrAfter(day, effectiveFrom)
    items.push({
      date,
      text: `מ-${formatDayMonth(date)} הסדר יתקיים גם ביום ${getHebrewDayLong(date)}`,
    })
  }
  for (const day of diff.removed) {
    const date = firstOccurrenceOnOrAfter(day, effectiveFrom)
    items.push({
      date,
      text: `מ-${formatDayMonth(date)} הסדר לא יתקיים עוד ביום ${getHebrewDayLong(date)}`,
    })
  }
  return items.sort((a, b) => a.date.localeCompare(b.date)).map((i) => i.text)
}

export function formatScheduledChangeLabel(effectiveFrom: string): string {
  return `שינוי מתוזמן מ-${formatDayMonth(effectiveFrom)}`
}

export function formatFirstDefinitionEffect(effectiveFrom: string): string {
  return `ההגדרה תחול מ-${formatDayMonth(effectiveFrom)}`
}

export function formatCancelPendingBody(effectiveFrom: string): string {
  return `השינוי שאמור לחול מיום ${getHebrewDayLong(effectiveFrom)}, ${formatDayMonth(effectiveFrom)} יימחק. ימי הפעילות יישארו כפי שהם היום.`
}

export function formatActivityDaysModalTitle(
  mode: 'create' | 'editPending' | 'firstDefinition',
  sederName: string,
): string {
  if (mode === 'editPending') return `עריכת השינוי המתוזמן - ${sederName}`
  return `ימי פעילות - ${sederName}`
}
