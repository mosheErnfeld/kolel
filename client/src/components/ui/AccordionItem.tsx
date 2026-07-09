import { useState, useId, type ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'

type AccordionItemProps = {
  title: string
  description?: string
  defaultOpen?: boolean
  action?: ReactNode
  disabled?: boolean
  children: ReactNode
}

export function AccordionItem({
  title,
  description,
  defaultOpen = false,
  action,
  disabled = false,
  children,
}: AccordionItemProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen)
  const contentId = useId()

  return (
    <div className="overflow-hidden rounded-xl border border-(--color-border) bg-(--color-bg-surface)">
      <div className="flex items-center gap-2 px-4 py-3">
        <button
          type="button"
          onClick={() => !disabled && setIsOpen((v) => !v)}
          disabled={disabled}
          aria-expanded={isOpen}
          aria-controls={contentId}
          className="flex flex-1 items-center gap-2 text-start text-sm font-medium text-(--color-text-primary) transition disabled:cursor-not-allowed disabled:opacity-60"
        >
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-(--color-text-muted) transition-transform ${
              isOpen ? 'rotate-180' : ''
            }`}
          />
          <span className="min-w-0">
            <span className="block truncate">{title}</span>
            {description && (
              <span className="mt-0.5 block truncate text-xs font-normal text-(--color-text-muted)">
                {description}
              </span>
            )}
          </span>
        </button>
        {action && (
          <div
            className="flex shrink-0 items-center gap-2"
            onClick={(e) => e.stopPropagation()}
          >
            {action}
          </div>
        )}
      </div>

      {isOpen && (
        <div
          id={contentId}
          className="border-t border-(--color-border) px-4 py-4"
        >
          {children}
        </div>
      )}
    </div>
  )
}
