import type { CalendarPeriodType } from '../../types/calendar.type'
import { PERIOD_THEME } from '../../constants/calendarStatus'

type PeriodTypeToggleProps = {
  value: CalendarPeriodType
  onChange: (v: CalendarPeriodType) => void
}

const OPTIONS: { value: CalendarPeriodType; label: string }[] = [
  { value: 'zman', label: 'זמן' },
  { value: 'bein_hazmanim', label: 'בין הזמנים' },
]

const IDLE_CHIP =
  'border-(--color-border) bg-(--color-bg-surface) text-(--color-text-secondary) hover:bg-(--color-primary-soft)'

export function PeriodTypeToggle({ value, onChange }: PeriodTypeToggleProps) {
  return (
    <div dir="rtl" role="radiogroup" aria-label="סוג תקופה" className="flex gap-2">
      {OPTIONS.map((opt) => {
        const active = value === opt.value
        const chipClass = active ? PERIOD_THEME[opt.value].chip : IDLE_CHIP
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(opt.value)}
            className={`inline-flex flex-1 items-center justify-center rounded-lg border px-3 py-1.5 text-xs font-medium transition ${chipClass}`}
          >
            {opt.label}
          </button>
        )
      })}
    </div>
  )
}
