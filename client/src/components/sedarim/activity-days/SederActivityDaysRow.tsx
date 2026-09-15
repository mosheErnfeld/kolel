import { Pencil } from 'lucide-react'
import { ACTIVITY_DAYS_COPY } from '../../../constants/activityDaysCopy'
import type { SederActivityDaysView } from '../../../types/calendar.type'
import { formatPendingDayNote } from '../../../utils/activityDaysHelpers'
import { formatPatternDaysLabel } from '../../../utils/calendarHelpers'

type SederActivityDaysRowProps = {
  view: SederActivityDaysView
  onEditDays: () => void
}

const ACTION_CLASS =
  'inline-flex items-center gap-1 text-xs font-medium text-(--color-primary) transition hover:underline'

export function SederActivityDaysRow({
  view,
  onEditDays,
}: SederActivityDaysRowProps) {
  const showEdit = !view.isLoading && !view.isError

  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="text-xs text-(--color-text-muted)">
        {ACTIVITY_DAYS_COPY.row.label}
      </span>
      {view.isLoading ? (
        <div className="h-5 w-40 animate-pulse rounded bg-(--color-bg-app)" />
      ) : view.isError ? (
        <span className="text-sm text-(--color-danger-text)">
          {ACTIVITY_DAYS_COPY.row.loadError}
        </span>
      ) : (
        <span className="text-sm text-(--color-text-primary)">
          {formatPatternDaysLabel(view.currentDays)}
        </span>
      )}
      {view.pendingDayKey != null ? (
        <span className="text-xs text-(--color-text-muted)">
          {formatPendingDayNote(view.pendingDayKey)}
        </span>
      ) : null}
      {showEdit ? (
        <button type="button" onClick={onEditDays} className={ACTION_CLASS}>
          <Pencil size={14} />
          {ACTIVITY_DAYS_COPY.row.edit}
        </button>
      ) : null}
    </div>
  )
}
