type SederHoursMode = 'absolute' | 'relative'

type SederHoursToggleProps = {
  value: SederHoursMode
  onChange: (v: SederHoursMode) => void
}

const OPTIONS: { value: SederHoursMode; label: string }[] = [
  { value: 'absolute', label: 'שעה מדויקת' },
  { value: 'relative', label: 'הזזה בדקות' },
]

const IDLE_CHIP =
  'border-(--color-border) bg-(--color-bg-surface) text-(--color-text-secondary) hover:bg-(--color-primary-soft)'
const ACTIVE_CHIP =
  'border-(--color-primary) bg-(--color-primary-soft) text-(--color-text-primary)'

export function SederHoursToggle({ value, onChange }: SederHoursToggleProps) {
  return (
    <div dir="rtl" role="radiogroup" aria-label="אופן הזנת שעות" className="flex gap-2">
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
