import { Check, Minus } from 'lucide-react'

type TriStateCheckboxProps = {
  checked: boolean | 'mixed'
  onChange: (next: boolean) => void
  label: string
}

export function TriStateCheckbox({ checked, onChange, label }: TriStateCheckboxProps) {
  const ariaChecked = checked === 'mixed' ? 'mixed' : checked

  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={ariaChecked}
      onClick={() => onChange(checked !== true)}
      className="inline-flex items-center gap-2 text-xs text-(--color-text-secondary) transition hover:text-(--color-primary) focus:outline-none focus-visible:ring-2 focus-visible:ring-(--color-primary) focus-visible:ring-offset-2"
    >
      <span
        className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
          checked === false
            ? 'border-(--color-border) bg-(--color-bg-surface)'
            : 'border-(--color-primary) bg-(--color-primary)'
        }`}
      >
        {checked === true && <Check className="h-3 w-3 text-white" strokeWidth={3} />}
        {checked === 'mixed' && <Minus className="h-3 w-3 text-white" strokeWidth={3} />}
      </span>
      <span>{label}</span>
    </button>
  )
}
