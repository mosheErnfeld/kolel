import type { BonusFrequency } from '../types/bonus.type'
import type { ReminderPeriodTarget } from '../types/reminder.type'
import { formatMonthHeLabel, getWeekDates, todayISO } from './time'

/** מקור יחיד לכל מפרידים בין חלקי משפט (מקף רגיל מהמקלדת). */
export const TEXT_SEP = ' - '

export const EFFECTIVE_FROM_PREFIX = 'כלל זה בתוקף מ-'
export const EFFECTIVE_ROW_BADGE = 'בתוקף'
export const FUTURE_ROW_BADGE = 'עתידי'

const DAY_OF_WEEK_HE: Record<number, string> = {
  0: 'ראשון',
  1: 'שני',
  2: 'שלישי',
  3: 'רביעי',
  4: 'חמישי',
  5: 'שישי',
  6: 'שבת',
}

export function dayOfWeekLabel(day: number): string {
  return DAY_OF_WEEK_HE[day] ?? String(day)
}

function isWeeklyFrequency(frequency: BonusFrequency | null | undefined): boolean {
  return frequency === 'weekly'
}

export function schedulePeriodNoun(
  frequency: BonusFrequency | null | undefined,
): 'שבוע' | 'חודש' {
  return isWeeklyFrequency(frequency) ? 'שבוע' : 'חודש'
}

/**
 * מקור יחיד לניסוח "דיווחי {השבוע|החודש} {הנוכחי|שעבר}".
 * משמש chips, סיכום, ו-periodTargetLabelByFrequency.
 */
export function reportingPeriodPhrase(
  target: ReminderPeriodTarget,
  frequency: BonusFrequency | null | undefined,
): string {
  const noun = schedulePeriodNoun(frequency)
  const suffix = target === 'current' ? 'הנוכחי' : 'שעבר'
  return `דיווחי ה${noun} ${suffix}`
}

export function periodTargetLabelByFrequency(
  target: ReminderPeriodTarget,
  frequency: BonusFrequency | null | undefined,
): string {
  return reportingPeriodPhrase(target, frequency)
}

export function buildReminderSummary(
  reminderDay: number,
  frequency: BonusFrequency | null | undefined,
  periodTarget: ReminderPeriodTarget,
): string {
  const phrase = reportingPeriodPhrase(periodTarget, frequency)
  if (isWeeklyFrequency(frequency)) {
    return `מתחיל להזכיר מיום ${dayOfWeekLabel(reminderDay)}${TEXT_SEP}על ${phrase}`
  }
  return `מתחיל להזכיר מיום ${reminderDay} בחודש${TEXT_SEP}על ${phrase}`
}

export function formatEffectiveFromLabel(
  effectiveFrom: string,
  frequency: BonusFrequency | null | undefined,
): string {
  if (isWeeklyFrequency(frequency)) {
    const dow = new Date(`${effectiveFrom}T12:00:00Z`).getUTCDay()
    const [y, m, d] = effectiveFrom.split('-')
    return `${dayOfWeekLabel(dow)}, ${Number(d)}.${Number(m)}.${y}`
  }
  return formatMonthHeLabel(effectiveFrom)
}

export function formatWeekPreview(dateString: string): string {
  const week = getWeekDates(dateString)
  const sunday = week[0]
  const saturday = week[6]
  const [, sm, sd] = sunday.split('-')
  const [ty, tm, td] = saturday.split('-')
  return `${dayOfWeekLabel(0)} ${Number(sd)}.${Number(sm)} - ${dayOfWeekLabel(6)} ${Number(td)}.${Number(tm)}.${ty}`
}

export function getPeriodTargetOptions(
  frequency: BonusFrequency | null | undefined,
): Array<{ value: ReminderPeriodTarget; label: string }> {
  const noun = isWeeklyFrequency(frequency) ? 'השבוע' : 'החודש'
  return [
    { value: 'current', label: `${noun} הנוכחי` },
    { value: 'previous', label: `${noun} שעבר` },
  ]
}

export function noScheduleWarning(): string {
  return `טרם הוגדר לוח${TEXT_SEP}התזכורת לא תופיע בשיחות`
}

export function addScheduleActionLabel(
  frequency: BonusFrequency | null | undefined,
): string {
  const noun = schedulePeriodNoun(frequency)
  return `+ הוסף הגדרה ל${noun}`
}

export function addScheduleFormTitle(
  frequency: BonusFrequency | null | undefined,
): string {
  const noun = schedulePeriodNoun(frequency)
  return `הוסף הגדרה ל${noun}`
}

export function streamEnabledLabel(enabled: boolean): string {
  return enabled ? 'פעילה' : 'כבויה'
}

export function streamDisabledNotice(): string {
  return `התזכורת כבויה${TEXT_SEP}לא תופיע בשיחות`
}

export function periodTargetFormLabel(): string {
  return 'תקופת דיווח'
}

export function periodTargetFormHint(
  frequency: BonusFrequency | null | undefined,
): string {
  const noun = schedulePeriodNoun(frequency)
  return `על איזה ${noun} דיווח לבדוק${TEXT_SEP}הנוכחי או שעבר`
}

export function reminderDayFormLabel(
  frequency: BonusFrequency | null | undefined,
): string {
  return isWeeklyFrequency(frequency) ? 'יום בשבוע' : 'יום בחודש'
}

export function editEffectiveFromLockedHint(): string {
  return `לא ניתן לשנות את תאריך תחילת הכלל${TEXT_SEP}למחיקה ויצירה מחדש`
}

export function shortMonthReminderDayHint(): string {
  return 'אם החודש קצר יותר (28/29/30 ימים), התזכורת יחול מהיום האחרון של החודש.'
}

export function deleteLastScheduleEntryMessage(): string {
  return `לאחר המחיקה לא יישאר לוח${TEXT_SEP}התזכורת לא תופיע בשיחות`
}

export function deleteNoEffectiveAfterMessage(
  frequency: BonusFrequency | null | undefined,
): string {
  const noun = schedulePeriodNoun(frequency)
  return `לאחר המחיקה לא תהיה הגדרה בתוקף ל${noun} הנוכחי.`
}

export function deleteScheduleEntryConfirmMessage(): string {
  return 'האם למחוק הגדרת תזכורת זו?'
}

export function isFutureScheduleEntry(effectiveFrom: string): boolean {
  return effectiveFrom > todayISO()
}
