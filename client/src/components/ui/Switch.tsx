type SwitchProps = {
  checked: boolean
  onChange: (next: boolean) => void
  disabled?: boolean
  'aria-label'?: string
}

export function Switch({ checked, onChange, disabled = false, 'aria-label': ariaLabel }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-block h-5 w-9 shrink-0 rounded-full transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-(--color-primary) focus-visible:ring-offset-2 ${
        checked ? 'bg-(--color-primary)' : 'bg-(--color-border)'
      } ${disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}
    >
      <span
        className={`pointer-events-none absolute top-1/2 right-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform duration-200 ${
          checked ? '-translate-x-[16px] -translate-y-1/2' : 'translate-x-0 -translate-y-1/2'
        }`}
      />
    </button>
  )
}
