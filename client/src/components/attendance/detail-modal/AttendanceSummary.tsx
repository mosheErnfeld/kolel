import type { ReactNode } from 'react'
import type { AttendanceRow } from '../../../types/attendance.type'
import { computeOnesDurationSeconds } from '../../../utils/attendanceHelpers'
import { hasOpenEntry } from '../../../utils/dayReportSlots'
import { formatDuration, formatDurationShort } from '../../../utils/time'
import { BoolIcon } from '../../ui/BoolIcon'

function Metric({ label, children }: { label: string; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="text-(--color-text-muted)">{label}</span>
      <span className="font-medium text-(--color-text-primary)">{children}</span>
    </span>
  )
}

/** משך נקי-לעין עם tooltip מדויק (עד שנייה). */
function Dur({ seconds }: { seconds: number | null }) {
  return <span title={formatDuration(seconds)}>{formatDurationShort(seconds)}</span>
}

function StatusMetrics({ row }: { row: AttendanceRow }) {
  switch (row.status) {
    case 'present':
    case 'partial':
      return (
        <>
          <Metric label="בזמן"><BoolIcon value={row.arrived_on_time} /></Metric>
          <Metric label="עד הסוף"><BoolIcon value={row.stayed_to_end} /></Metric>
          <Metric label="משך"><Dur seconds={row.total_seconds} /></Metric>
        </>
      )
    case 'ones_partial': {
      const { total, pending } = computeOnesDurationSeconds(row.ones?.periods ?? [])
      return (
        <>
          <Metric label="נוכח"><Dur seconds={row.total_seconds} /></Metric>
          <Metric label="אונס">
            <Dur seconds={total} />
            {pending > 0 && (
              <span className="ms-1 text-xs font-normal text-(--color-text-muted)">
                (<Dur seconds={pending} /> ממתינים)
              </span>
            )}
          </Metric>
        </>
      )
    }
    case 'ones_regular':
      return <span className="font-medium text-(--color-text-primary)">אונס מלא - כל הסדר</span>
    case 'absent':
      return <span className="font-medium text-(--color-text-primary)">לא נכח</span>
    default:
      return null
  }
}

type AttendanceSummaryProps = {
  row: AttendanceRow
}

// שורת-מטריקות קומפקטית status-aware, משלימה את ה-timeline בלי לחזור עליו.
export function AttendanceSummary({ row }: AttendanceSummaryProps) {
  if (row.status === 'not_assigned') return null

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm">
      <StatusMetrics row={row} />
      {hasOpenEntry(row) && (
        <span className="font-medium text-amber-600">עדיין בפנים - חסרה יציאה</span>
      )}
    </div>
  )
}
