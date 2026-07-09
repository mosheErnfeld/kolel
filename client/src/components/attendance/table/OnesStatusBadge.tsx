import type { AttendanceRow, OnesInfo } from '../../../types/attendance.type'
import { STATUS_CONFIG, statusBadgeClass } from '../../../constants/attendanceStatus'
import { ONES_TYPE_CONFIG } from '../../../constants/onesType'

type OnesStatusBadgeProps = {
  status: AttendanceRow['status']
  ones: OnesInfo | null
}

export function OnesStatusBadge({ status, ones }: OnesStatusBadgeProps) {
  if (status !== 'ones_regular' && status !== 'ones_partial') {
    return (
      <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${statusBadgeClass(status)}`}>
        {STATUS_CONFIG[status].label}
      </span>
    )
  }

  const onesType = status === 'ones_regular' ? 'regular' : 'partial'
  const typeConf = ONES_TYPE_CONFIG[onesType]
  const periods = ones?.periods ?? []
  const activePeriods = periods.filter((p) => p.status !== 'rejected')
  const count = activePeriods.length

  const allApproved = count > 0 && activePeriods.every((p) => p.status === 'approved')
  const allPending = count > 0 && activePeriods.every((p) => p.status === 'pending')
  const cornerBadgeClasses = allApproved
    ? 'bg-emerald-500'
    : allPending
      ? 'bg-gray-400'
      : 'bg-amber-400'

  return (
    <span className="relative inline-flex items-center">
      <span
        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${typeConf.classes}`}
      >
        {typeConf.label}
        {onesType === 'partial' && count > 1 && (
          <span className="rounded-full bg-white/30 px-1 text-[10px] leading-none">
            {count}
          </span>
        )}
      </span>
      {count > 0 && (
        <span
          className={`absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border border-white ${cornerBadgeClasses}`}
          title={allApproved ? 'כל התקופות אושרו' : allPending ? 'ממתין לאישור' : 'אישור חלקי'}
        />
      )}
    </span>
  )
}
