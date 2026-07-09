import { ChevronLeft } from 'lucide-react'

type ChevronToggleProps = {
  isOpen: boolean
  onToggle: () => void
  /** label ב-aria + title. ברירת מחדל "הרחב/קפל". */
  label?: string
  /** גודל האייקון בפיקסלים. ברירת מחדל 14. */
  size?: number
  /** className נוסף לכפתור עצמו (לתאים בטבלה: `mr-1` וכו'). */
  className?: string
}

/**
 * כפתור פתח/סגור גנרי עם חץ מסתובב.
 *
 * UI primitive — בלי לוגיקת state. הקומפוננטה המכילה מנהלת את ה-state
 * (לרוב דרך `useCollapsibleRows`). מתאים לטבלאות, פאנלים, accordion-ים.
 *
 * Direction note: ה-CSS משתמש ב-`-rotate-90` כשפתוח כדי שהחץ יצביע למטה
 * (במצב פתוח = "הרחבת תוכן למטה"). בסגור: החץ פונה שמאלה (RTL → קדימה).
 *
 * @example
 * ```tsx
 * <ChevronToggle isOpen={open} onToggle={() => setOpen(v => !v)} label="הרחב אברך" />
 * ```
 */
export function ChevronToggle({
  isOpen,
  onToggle,
  label = 'הרחב/קפל',
  size = 14,
  className = '',
}: ChevronToggleProps) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation()
        onToggle()
      }}
      aria-expanded={isOpen}
      aria-label={label}
      title={label}
      className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-(--color-text-muted) transition-colors hover:bg-(--color-primary-soft) hover:text-(--color-primary) ${className}`}
    >
      <ChevronLeft
        size={size}
        strokeWidth={2.5}
        className={`transition-transform duration-200 ${isOpen ? '-rotate-90' : ''}`}
      />
    </button>
  )
}
