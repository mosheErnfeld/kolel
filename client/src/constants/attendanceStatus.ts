import type { AttendanceRow } from '../types/attendance.type'

type Status = AttendanceRow['status']

/**
 * מקור אמת יחיד לצבעי הסטטוסים בטאב הנוכחות.
 * כל ייצוג (תווית בטבלה / נקודת צבע בסרגל הסיכום) נגזר מ-tone אחד פר-סטטוס,
 * דרך TONE_STYLES - כך שאין כפילות צבעים בין קומפוננטות.
 */
export type StatusTone = 'emerald' | 'amber' | 'red' | 'sky' | 'violet' | 'gray'

export const TONE_STYLES: Record<StatusTone, { badge: string; dot: string }> = {
  emerald: { badge: 'bg-emerald-100 text-emerald-800', dot: 'bg-emerald-500' },
  amber:   { badge: 'bg-amber-100 text-amber-800',     dot: 'bg-amber-500' },
  red:     { badge: 'bg-red-100 text-red-700',         dot: 'bg-red-500' },
  sky:     { badge: 'bg-sky-100 text-sky-800',         dot: 'bg-sky-500' },
  violet:  { badge: 'bg-violet-100 text-violet-800',   dot: 'bg-violet-500' },
  gray:    { badge: 'bg-gray-100 text-gray-400',       dot: 'bg-gray-400' },
}

export const STATUS_CONFIG: Record<Status, { label: string; tone: StatusTone }> = {
  present:      { label: 'נוכח',     tone: 'emerald' },
  partial:      { label: 'חלקי',     tone: 'amber' },
  absent:       { label: 'חסר',      tone: 'red' },
  ones_regular: { label: 'אונס ר',   tone: 'sky' },
  ones_partial: { label: 'אונס ח',   tone: 'violet' },
  not_assigned: { label: 'לא משויך', tone: 'gray' },
}

/** סגנון התווית (badge) לסטטוס - נגזר מה-tone, מקור אמת אחד. */
export function statusBadgeClass(status: Status): string {
  return TONE_STYLES[STATUS_CONFIG[status].tone].badge
}

/**
 * קיבוץ סטטוסים ל-3 קבוצות סיכום לסרגל היומי.
 * null = לא נספר (not_assigned). מקור אמת יחיד לקיבוץ - computeDaySummary שואב מכאן.
 */
export type SummaryBucket = 'present' | 'ones' | 'absent'

export const STATUS_BUCKET: Record<Status, SummaryBucket | null> = {
  present:      'present',
  partial:      'present',
  ones_regular: 'ones',
  ones_partial: 'ones',
  absent:       'absent',
  not_assigned: null,
}

export const SUMMARY_BUCKET_META: Record<SummaryBucket, { label: string; tone: StatusTone }> = {
  present: { label: 'נוכחים', tone: 'emerald' },
  ones:    { label: 'אונס',   tone: 'sky' },
  absent:  { label: 'חסר',    tone: 'red' },
}
