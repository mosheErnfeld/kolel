import { Pencil } from 'lucide-react'
import { ACTIVITY_DAYS_COPY } from '../../../constants/activityDaysCopy'
import { WEEK_DAY_ORDER } from '../../../constants/calendarStatus'
import type { SederActivityDaysView } from '../../../types/calendar.type'
import { SederActivityDaysStrip } from './SederActivityDaysStrip'

type SederActivityDaysRowProps = {
  view: SederActivityDaysView
  onEditDays: () => void
  onEditPending: () => void
  onCancelPending: () => void
}

const ACTION_CLASS =
  'inline-flex items-center gap-1 text-sm font-medium text-(--color-primary) transition hover:underline'

export function SederActivityDaysRow({
  view,
  onEditDays,
  onEditPending,
  onCancelPending,
}: SederActivityDaysRowProps) {
  const showActions = !view.isLoading && !view.isError
  const allDaysOff = WEEK_DAY_ORDER.every((key) => !view.currentDays[key])

  return (
    <div className="flex w-full flex-col gap-1">
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-xs text-(--color-text-muted)">
          {ACTIVITY_DAYS_COPY.row.label}
        </span>
        {view.isLoading ? (
          <div className="h-7 w-56 animate-pulse rounded bg-(--color-bg-app)" />
        ) : view.isError ? (
          <span className="text-sm text-(--color-danger-text)">
            {ACTIVITY_DAYS_COPY.row.loadError}
          </span>
        ) : (
          <>
            <SederActivityDaysStrip value={view.currentDays} />
            {!view.hasSavedPattern ? (
              <span className="text-xs text-(--color-text-muted)">
                {ACTIVITY_DAYS_COPY.row.fallbackNotice}
              </span>
            ) : null}
            {allDaysOff ? (
              <span className="text-xs text-(--color-text-muted)">
                {ACTIVITY_DAYS_COPY.row.allDaysOff}
              </span>
            ) : null}
          </>
        )}
        {showActions && !view.hasPending ? (
          <button type="button" onClick={onEditDays} className={ACTION_CLASS}>
            <Pencil size={14} />
            {ACTIVITY_DAYS_COPY.row.changeDays}
          </button>
        ) : null}
      </div>
      {showActions && view.hasPending ? (
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-xs text-(--color-text-muted)">{view.pendingLabel}</p>
          <div className="flex items-center gap-3">
            <button type="button" onClick={onEditPending} className={ACTION_CLASS}>
              {ACTIVITY_DAYS_COPY.row.editPending}
            </button>
            <button type="button" onClick={onCancelPending} className={ACTION_CLASS}>
              {ACTIVITY_DAYS_COPY.row.cancelPending}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
