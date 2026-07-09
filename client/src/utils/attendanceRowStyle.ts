import type { AttendanceRow } from '../types/attendance.type'
import { hasAutoExit, hasOnesPendingApproval } from './attendanceHelpers'

/**
 * מחזירה שם CSS class לשורה בטבלת נוכחות לפי מצב הנתונים.
 * משמש ב-getRowClass של DataTable עבור AttendanceTable.
 *
 * עדיפות:
 *  1. יציאה אוטומטית (exit_source === 'auto') — row-auto-exit — דורש תיקון ידני
 *  2. אונס ממתין לאישור (ones.status === 'pending') — row-ones-pending — דורש אישור מנהל
 *
 * הצביעה נשארת explicit: רק auto-exit ו-ones-pending (פעולה תקועה אצל המנהל).
 * "חסר טופס" נספר ב-needsHandling אך אינו צובע - הטיפול בו אצל האברך.
 */
export function getAttendanceRowClass(row: AttendanceRow): string | undefined {
  if (hasAutoExit(row)) return 'row-auto-exit'
  if (hasOnesPendingApproval(row)) return 'row-ones-pending'
  return undefined
}
