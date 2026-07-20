import type { CalendarDayEditableType } from '../../types/calendar.type'

type DayTypeToggleProps = {
  value: CalendarDayEditableType
  onChange: (v: CalendarDayEditableType) => void
}

const OPTIONS: { value: CalendarDayEditableType; label: string }[] = [
  { value: 'learning', label: 'יום לימוד' },
  { value: 'no_learning', label: 'אין לימודים' },
]

const IDLE_CHIP =
  'border-(--color-border) bg-(--color-bg-surface) text-(--color-text-secondary) hover:bg-(--color-primary-soft)'
const ACTIVE_CHIP =
  'border-(--color-primary) bg-(--color-primary-soft) text-(--color-text-primary)'

export function DayTypeToggle({ value, onChange }: DayTypeToggleProps) {
  return (
    <div dir="rtl" role="radiogroup" aria-label="מצב יום" className="flex gap-2">
      {OPTIONS.map((opt) => {
        const active = value === opt.value
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(opt.value)}
            className={`inline-flex flex-1 items-center justify-center rounded-lg border px-3 py-1.5 text-xs font-medium transition ${active ? ACTIVE_CHIP : IDLE_CHIP}`}
          >
            {opt.label}
          </button>
        )
      })}
    </div>
  )
}
