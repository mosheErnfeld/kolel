type FormFooterProps = {
  onCancel: () => void
  isSubmitting: boolean
  submitLabel: string
  size?: 'sm' | 'md'
  /** מונע שמירה גם כשלא שומרים כרגע (למשל חפיפה שנשקפת בזמן-אמת). */
  disabled?: boolean
}

export function FormFooter({
  onCancel,
  isSubmitting,
  submitLabel,
  size = 'md',
  disabled = false,
}: FormFooterProps) {
  const isSm = size === 'sm'
  const cancelCls = isSm
    ? 'inline-flex items-center justify-center rounded-lg border border-(--color-border) bg-(--color-bg-surface) px-3 py-1.5 text-xs font-medium text-(--color-text-secondary) transition hover:bg-(--color-primary-soft) disabled:cursor-not-allowed disabled:opacity-60'
    : 'rounded-lg border border-(--color-border) px-4 py-2 text-sm text-(--color-text-secondary) transition hover:bg-(--color-primary-soft) disabled:opacity-50'
  const submitCls = isSm
    ? 'inline-flex items-center justify-center rounded-lg bg-(--color-primary) px-3 py-1.5 text-xs font-medium text-white transition hover:bg-(--color-primary-hover) disabled:cursor-not-allowed disabled:opacity-60'
    : 'rounded-lg bg-(--color-primary) px-4 py-2 text-sm font-medium text-white transition hover:bg-(--color-primary-hover) disabled:opacity-60'

  return (
    <div className="flex items-center justify-end gap-2">
      <button type="button" onClick={onCancel} disabled={isSubmitting} className={cancelCls}>
        ביטול
      </button>
      <button type="submit" disabled={isSubmitting || disabled} className={submitCls}>
        {isSubmitting ? 'שומר...' : submitLabel}
      </button>
    </div>
  )
}
