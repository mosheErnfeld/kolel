import type { AttendanceRow, OnesPeriod } from '../types/attendance.type'
import { STATUS_BUCKET } from '../constants/attendanceStatus'
import { formatHM, timeToSeconds } from './time'

export function computeOnesDurationSeconds(
  periods: OnesPeriod[],
): { total: number; pending: number } {
  let total = 0
  let pending = 0
  for (const p of periods) {
    if (p.status === 'rejected') continue
    const secs = Math.max(0, timeToSeconds(p.absent_to) - timeToSeconds(p.absent_from))
    total += secs
    if (p.status === 'pending') pending += secs
  }
  return { total, pending }
}

export function formatOnesTimeRange(
  period: Pick<OnesPeriod, 'ones_type' | 'absent_from' | 'absent_to'>,
): string {
  const from = formatHM(period.absent_from)
  const to = formatHM(period.absent_to)
  return period.ones_type === 'regular'
    ? `כל הסדר (${from}-${to})`
    : `${from}-${to}`
}

export function hasAutoExit(row: AttendanceRow): boolean {
  return row.events.some((e) => e.exit_source === 'auto')
}

export function hasOnesPendingApproval(row: AttendanceRow): boolean {
  return (row.ones?.periods ?? []).some((p) => p.status === 'pending')
}

export function hasOnesMissingForm(row: AttendanceRow): boolean {
  return (row.ones?.periods ?? []).some((p) => p.status !== 'rejected' && !p.form_submitted)
}

/**
 * predicate יחיד לספירת ולסינון "דורש טיפול" בטאב היומי.
 * אינו משמש לצביעת שורות - הצביעה נשארת explicit ב-getAttendanceRowClass
 * (auto-exit + ones-pending בלבד; "חסר טופס" נספר אך לא צובע).
 */
export function needsHandling(row: AttendanceRow): boolean {
  return hasAutoExit(row) || hasOnesPendingApproval(row) || hasOnesMissingForm(row)
}

/**
 * סיכום מצב היום לטאב הנוכחות היומי.
 * שונה מ-AttendanceDaySummary (per-day של summary שבועי/חודשי מהשרת).
 */
export type DaySummary = {
  present: number
  ones: number
  absent: number
  needsHandling: number
}

export function computeDaySummary(rows: AttendanceRow[]): DaySummary {
  const summary: DaySummary = { present: 0, ones: 0, absent: 0, needsHandling: 0 }
  for (const row of rows) {
    const bucket = STATUS_BUCKET[row.status]
    if (bucket) summary[bucket] += 1
    if (needsHandling(row)) summary.needsHandling += 1
  }
  return summary
}
