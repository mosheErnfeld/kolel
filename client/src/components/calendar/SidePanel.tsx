import { useEffect, useRef, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'

type SidePanelProps = {
  titlePrimary: string
  titleSecondary?: string
  onPrev?: () => void
  onNext?: () => void
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
}

export function SidePanel({
  titlePrimary,
  titleSecondary,
  onPrev,
  onNext,
  onClose,
  children,
  footer,
}: SidePanelProps) {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    containerRef.current?.focus()

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const navBtn =
    'inline-flex h-8 w-8 items-center justify-center rounded-md text-(--color-text-muted) transition hover:bg-(--color-primary-soft) hover:text-(--color-text-secondary)'

  return (
    <div
      ref={containerRef}
      role="complementary"
      aria-label={titlePrimary}
      tabIndex={-1}
      className="flex h-full flex-col rounded-xl border border-(--color-border) bg-(--color-bg-surface) outline-none"
    >
      <div className="flex items-start justify-between gap-2 border-b border-(--color-border) px-4 py-3">
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold text-(--color-text-primary)">
            {titlePrimary}
          </h2>
          {titleSecondary && (
            <p className="text-xs text-(--color-text-muted)">{titleSecondary}</p>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          {onPrev && (
            <button
              type="button"
              onClick={onPrev}
              className={navBtn}
              aria-label="יום קודם"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          )}
          {onNext && (
            <button
              type="button"
              onClick={onNext}
              className={navBtn}
              aria-label="יום הבא"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className={navBtn}
            aria-label="סגור"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-3">{children}</div>

      {footer ? (
        <div className="border-t border-(--color-border) px-4 py-3">{footer}</div>
      ) : null}
    </div>
  )
}
