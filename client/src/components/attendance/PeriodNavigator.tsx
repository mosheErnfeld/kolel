import { ChevronLeft, ChevronRight } from 'lucide-react'

type PeriodNavigatorProps = {
  label: string
  onPrev: () => void
  onNext: () => void
  onToday?: () => void
  isToday?: boolean
  todayLabel?: string
}

export function PeriodNavigator({
  label,
  onPrev,
  onNext,
  onToday,
  isToday = false,
  todayLabel = 'היום',
}: PeriodNavigatorProps) {
  const navBtn =
    'inline-flex h-9 w-9 items-center justify-center rounded-lg border border-(--color-border) bg-(--color-bg-surface) text-(--color-text-secondary) transition hover:bg-(--color-primary-soft) hover:text-(--color-primary) disabled:cursor-not-allowed disabled:opacity-40'

  return (
    <div className="flex items-center gap-2">
      {onToday && (
        <button
          type="button"
          onClick={onToday}
          disabled={isToday}
          className="rounded-lg border border-(--color-border) bg-(--color-bg-surface) px-3 h-9 text-sm text-(--color-text-secondary) transition hover:bg-(--color-primary-soft) disabled:cursor-not-allowed disabled:opacity-40"
        >
          {todayLabel}
        </button>
      )}

      <div className="flex items-center gap-1">
        {/* RTL: ChevronRight = קודם (ימין), ChevronLeft = הבא (שמאל) */}
        <button type="button" onClick={onPrev} className={navBtn} aria-label="תקופה קודמת">
          <ChevronRight className="h-4 w-4" />
        </button>

        <span className="min-w-40 text-center text-sm font-medium text-(--color-text-primary)">
          {label}
        </span>

        <button type="button" onClick={onNext} className={navBtn} aria-label="תקופה הבאה">
          <ChevronLeft className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
