import { useEffect, useRef, type ReactNode } from 'react'

const FOCUSABLE_SELECTOR =
  'input:not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'

/** מחרוזות שלמות בכוונה - Tailwind סורק טקסט ולא מייצר מחלקה שנבנתה באינטרפולציה. */
const ALIGN_CLASS: Record<'start' | 'end', string> = {
  start: 'start-0',
  end: 'end-0',
}

type AnchoredPopoverProps = {
  label: string
  onClose: () => void
  children: ReactNode
  /** יישור לוגי (RTL-aware) ביחס להורה - `start`=צד-פתיחת-הטקסט, `end`=הצד הנגדי. ברירת מחדל: 'start' (ההתנהגות הקיימת). */
  align?: 'start' | 'end'
}

export function AnchoredPopover({
  label,
  onClose,
  children,
  align = 'start',
}: AnchoredPopoverProps) {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null
    const container = containerRef.current

    const initialFocusable = container?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR)
    if (initialFocusable) {
      initialFocusable.focus()
    } else {
      container?.focus()
    }

    const handleClickOutside = (e: MouseEvent) => {
      if (container && !container.contains(e.target as Node)) {
        onClose()
      }
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
        return
      }

      if (e.key !== 'Tab' || !container) return

      const focusables = Array.from(
        container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      )
      // פחות מ-2 אלמנטים - אין מה "ללכוד" (Tab יעבור החוצה כרגיל, בלי מלכודת שמחזירה למקום).
      if (focusables.length <= 1) return

      const first = focusables[0]
      const last = focusables[focusables.length - 1]

      if (e.shiftKey) {
        if (document.activeElement === first) {
          e.preventDefault()
          last.focus()
        }
      } else if (document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      window.removeEventListener('keydown', handleKeyDown)
      previouslyFocused?.focus()
    }
  }, [onClose])

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="false"
      aria-label={label}
      tabIndex={-1}
      className={`absolute top-full ${ALIGN_CLASS[align]} z-20 mt-1 w-80 max-w-[90vw] rounded-lg border border-(--color-border) bg-(--color-bg-surface) p-3 shadow-lg`}
    >
      {children}
    </div>
  )
}
