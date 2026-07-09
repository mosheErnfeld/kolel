import type { ReactNode } from 'react'

type ActionButtonProps = {
  label: string
  icon: ReactNode
  onClick: () => void
  variant?: 'default' | 'danger'
  disabled?: boolean
  /** Tooltip override (defaults to `label`). Useful to explain a disabled state. */
  title?: string
}

export function ActionButton({
  label,
  icon,
  onClick,
  variant = 'default',
  disabled = false,
  title,
}: ActionButtonProps) {
  const hoverClasses =
    variant === 'danger'
      ? 'hover:bg-(--color-danger-bg) hover:text-(--color-danger-text)'
      : 'hover:bg-(--color-primary-soft) hover:text-(--color-primary)'
  return (
    <button
      type="button"
      disabled={disabled}
      className={`grid h-8 w-8 place-items-center rounded text-(--color-text-muted) transition ${hoverClasses} disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-(--color-text-muted)`}
      aria-label={label}
      title={title ?? label}
      onClick={(event) => {
        event.stopPropagation()
        if (disabled) return
        onClick()
      }}
    >
      {icon}
    </button>
  )
}
