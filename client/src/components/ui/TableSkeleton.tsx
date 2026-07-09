type TableSkeletonProps = {
  /** מספר שורות "דמה" להציג. ברירת מחדל: 6. */
  rowCount?: number
  /** מספר תאים בכל שורה (כולל עמודת השם). ברירת מחדל: 8. */
  columnCount?: number
  /** טקסט accessibility (sr-only) — למשתמשי screen readers. */
  ariaLabel?: string
  /** card = מסגרת לבנה (נוכחות); flat = ללא מסגרת (דפי full-bleed). */
  variant?: 'card' | 'flat'
}

/**
 * Skeleton loading state גנרי לטבלאות.
 * Reusable — מציג שורות פולסטיות שמדמות את מבנה הטבלה,
 * עדיף על טקסט "טוען..." מבחינת תפיסת מהירות (perceived performance).
 *
 * @example
 * ```tsx
 * if (query.isLoading) {
 *   return <TableSkeleton rowCount={8} columnCount={9} ariaLabel="טוען נוכחות..." />
 * }
 * ```
 */
export function TableSkeleton({
  rowCount = 6,
  columnCount = 8,
  ariaLabel = 'טוען...',
  variant = 'card',
}: TableSkeletonProps) {
  const wrapperClassName =
    variant === 'flat'
      ? 'flex min-h-0 flex-1 flex-col gap-2'
      : 'flex min-h-0 flex-1 flex-col gap-2 rounded-xl border border-(--color-border) bg-(--color-bg-surface) p-3'

  return (
    <div
      className={wrapperClassName}
      role="status"
      aria-busy="true"
      aria-label={ariaLabel}
    >
      <span className="sr-only">{ariaLabel}</span>
      {/* header */}
      <div className="flex gap-2 border-b border-(--color-border) pb-2">
        {Array.from({ length: columnCount }).map((_, i) => (
          <div
            key={`h-${i}`}
            className="h-4 flex-1 animate-pulse rounded bg-(--color-bg-app)"
            style={{ animationDelay: `${i * 30}ms` }}
          />
        ))}
      </div>
      {/* rows */}
      {Array.from({ length: rowCount }).map((_, rowIdx) => (
        <div key={`r-${rowIdx}`} className="flex gap-2">
          {Array.from({ length: columnCount }).map((_, colIdx) => (
            <div
              key={`c-${rowIdx}-${colIdx}`}
              className="h-6 flex-1 animate-pulse rounded bg-(--color-bg-app)"
              style={{ animationDelay: `${(rowIdx * columnCount + colIdx) * 30}ms` }}
            />
          ))}
        </div>
      ))}
    </div>
  )
}
