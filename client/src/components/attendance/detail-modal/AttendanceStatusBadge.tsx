import type { AttendanceRow } from '../../../types/attendance.type'
import { STATUS_CONFIG, statusBadgeClass } from '../../../constants/attendanceStatus'

type AttendanceStatusBadgeProps = {
  status: AttendanceRow['status']
}

export function AttendanceStatusBadge({ status }: AttendanceStatusBadgeProps) {
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${statusBadgeClass(status)}`}>
      {STATUS_CONFIG[status].label}
    </span>
  )
}
