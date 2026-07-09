import { Clock, Zap } from 'lucide-react'
import { STATUS_CONFIG, statusBadgeClass } from '../../constants/attendanceStatus'
import type { AttendanceRow } from '../../types/attendance.type'

type StatusCellProps = {
  status: AttendanceRow['status'] | null
  autoExit?: boolean
  onesPending?: boolean
}

export function StatusCell({ status, autoExit = false, onesPending = false }: StatusCellProps) {
  if (status === null) {
    return (
      <span className="inline-flex items-center rounded px-2 py-0.5 text-xs text-(--color-text-muted)">
        —
      </span>
    )
  }

  if (status === 'not_assigned') {
    return (
      <span
        className="inline-flex items-center rounded px-2 py-0.5 text-xs text-(--color-text-muted)"
        title="האברך לא היה משויך בתאריך זה"
      >
        —
      </span>
    )
  }

  const { label } = STATUS_CONFIG[status]

  const tooltipParts = [label]
  if (onesPending) tooltipParts.push('אונס שממתין לאישור')
  if (autoExit) tooltipParts.push('יציאה אוטומטית')

  return (
    <span className="relative inline-flex items-center" title={tooltipParts.join(' · ')}>
      <span className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-medium ${statusBadgeClass(status)}`}>
        {label}
      </span>

      {onesPending && (
        <span
          className="absolute -top-1.5 -inset-s-1.5 grid size-4 place-items-center rounded-full bg-white text-(--color-primary) shadow ring-1 ring-(--color-primary)"
          aria-label="אונס שממתין לאישור"
        >
          <Clock className="size-2.5" strokeWidth={2.5} />
        </span>
      )}

      {autoExit && (
        <span
          className="absolute -top-1.5 -inset-e-1.5 grid size-4 place-items-center rounded-full bg-white text-orange-600 shadow ring-1 ring-orange-500"
          aria-label="יציאה אוטומטית"
        >
          <Zap className="size-2.5" strokeWidth={2.5} />
        </span>
      )}
    </span>
  )
}
