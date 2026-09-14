import { ArrowLeft, Loader2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { SederLegendItem, SederPatternGroup } from '../../types/calendar.type'
import { ErrorPanel } from '../ui/ErrorPanel'
import { formatHM } from '../../utils/time'
import { ACTIVITY_DAYS_COPY } from '../../constants/activityDaysCopy'
import {
  FALLBACK_PATTERN_DAYS,
  formatActivityDaysTitle,
  formatPatternDaysLabel,
  toPatternDays,
} from '../../utils/calendarHelpers'

type SederActivityDaysPopoverProps = {
  seder: SederLegendItem
  group: SederPatternGroup | null
  isLoading: boolean
  isError: boolean
}

export function SederActivityDaysPopover({
  seder,
  group,
  isLoading,
  isError,
}: SederActivityDaysPopoverProps) {
  return (
    <div className="flex flex-col gap-3">
      <h3 className="text-sm font-semibold text-(--color-text-primary)">
        {formatActivityDaysTitle(seder.name)}
      </h3>

      <div className="rounded-lg border border-(--color-primary) bg-(--color-primary-soft) px-3 py-2">
        {isLoading ? (
          <div
            className="flex items-center gap-2 text-sm text-(--color-text-secondary)"
            role="status"
            aria-label="טוען ימי פעילות..."
          >
            <Loader2 className="h-4 w-4 animate-spin text-(--color-primary)" />
            <span>טוען ימי פעילות...</span>
          </div>
        ) : isError ? (
          <ErrorPanel variant="compact" message="שגיאה בטעינת ימי הפעילות." />
        ) : !group ? (
          <p className="text-sm text-(--color-text-secondary)">
            לא ניתן להציג את ימי הפעילות כרגע - רענן את הדף ונסה שוב.
          </p>
        ) : group.effective ? (
          <p className="text-sm font-medium text-(--color-text-primary)">
            כל שבוע: {formatPatternDaysLabel(toPatternDays(group.effective))}
          </p>
        ) : (
          <p className="text-sm font-medium text-(--color-text-primary)">
            לא הוגדרו ימי פעילות - ברירת המחדל: {formatPatternDaysLabel(FALLBACK_PATTERN_DAYS)}
          </p>
        )}
        <p className="text-xs text-(--color-text-secondary)">
          שעות: {formatHM(seder.start_time)} - {formatHM(seder.end_time)}
        </p>
      </div>

      <div className="flex flex-col gap-1.5 border-t border-(--color-border) pt-2">
        <Link
          to={`/sedarim/${seder.id}`}
          className="inline-flex items-center gap-1 text-sm font-medium text-(--color-primary) transition hover:underline"
        >
          {ACTIVITY_DAYS_COPY.calendarPopoverCta}
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
        </Link>
        <p className="text-xs text-(--color-text-muted)">
          לביטול או שינוי שעות בתאריך מסוים - לחץ על התאריך בלוח
        </p>
      </div>
    </div>
  )
}
