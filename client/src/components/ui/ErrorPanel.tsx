type ErrorPanelProps = {
  message: string
  /** ברירת מחדל: 'normal'. 'compact' = padding קטן יותר ל-section פנימי. */
  variant?: 'normal' | 'compact'
}

export function ErrorPanel({ message, variant = 'normal' }: ErrorPanelProps) {
  const padding = variant === 'compact' ? 'p-5 text-sm' : 'p-7'
  return (
    <section
      className={`rounded-xl border border-red-200 bg-red-50 text-red-700 shadow-sm ${padding}`}
    >
      {message}
    </section>
  )
}
