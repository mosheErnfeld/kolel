type SectionHeaderProps = {
  title: string
  description?: string
  action?: React.ReactNode
  /**
   * אם true, נעטף ב-sticky wrapper שמתאים ל-section עם `p-7` (overlap negative margin).
   */
  sticky?: boolean
  stickyRef?: (el: HTMLDivElement | null) => void
}

export function SectionHeader({
  title,
  description,
  action,
  sticky,
  stickyRef,
}: SectionHeaderProps) {
  const inner = (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
      <div className="min-w-0">
        <h2 className="text-xl font-semibold text-(--color-text-primary)">{title}</h2>
        {description && (
          <p className="mt-1 text-sm text-(--color-text-secondary)">{description}</p>
        )}
      </div>
      {action && (
        <div className="flex shrink-0 items-center gap-2 sm:mt-0.5">{action}</div>
      )}
    </div>
  )

  if (sticky) {
    return (
      <div
        ref={stickyRef}
        className="sticky top-0 z-20 -mx-7 mb-4 border-b border-(--color-border) bg-(--color-bg-surface) px-7 pb-4 pt-1"
      >
        {inner}
      </div>
    )
  }

  return inner
}
