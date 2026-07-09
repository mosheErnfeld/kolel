import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

type DrawerProps = {
  isOpen: boolean
  title: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
  width?: number
}

export function Drawer({ isOpen, title, onClose, children, footer, width = 420 }: DrawerProps) {
  useEffect(() => {
    if (!isOpen) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isOpen, onClose])

  return createPortal(
    <>
      <div
        className={`fixed inset-0 z-50 bg-(--color-overlay) transition-opacity duration-300 ${
          isOpen ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
        onClick={onClose}
        role="presentation"
        aria-hidden={!isOpen}
      />
      <div
        style={{ width }}
        className={`fixed inset-y-0 left-0 z-50 flex max-w-full flex-col border-r border-(--color-border) bg-(--color-bg-surface) shadow-xl transition-transform duration-300 ${
          isOpen ? 'translate-x-0' : 'pointer-events-none -translate-x-full'
        }`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        aria-hidden={!isOpen}
      >
        <div className="flex items-center justify-between border-b border-(--color-border) px-5 py-4">
          <h3 className="text-lg font-semibold text-(--color-text-primary)">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-(--color-text-muted) transition hover:bg-(--color-primary-soft) hover:text-(--color-text-secondary)"
            aria-label="סגור"
          >
            ×
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>

        {footer ? (
          <div className="border-t border-(--color-border) px-5 py-4">{footer}</div>
        ) : null}
      </div>
    </>,
    document.body,
  )
}
