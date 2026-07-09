import { useState, useRef, useMemo, useEffect, type ReactNode } from 'react'
import { Search, X, Loader2, Check, Plus } from 'lucide-react'

type SearchableSelectProps<T> = {
  items: T[]
  value: T | null
  onChange: (item: T | null) => void
  getItemId: (item: T) => number | string
  getItemLabel: (item: T) => string
  renderItem?: (item: T) => ReactNode
  filterFn?: (item: T, query: string) => boolean
  placeholder?: string
  emptyMessage?: string
  noResultsMessage?: string
  isLoading?: boolean
  disabled?: boolean
  /** When true the list renders inline (in-flow) instead of as an absolute dropdown.
   *  Use inside modals or constrained containers where overflow clips absolute elements. */
  inline?: boolean
  /** When true and no results match the query, shows an "הוסף: {query}" option. */
  creatable?: boolean
  /** Called when the user selects the "הוסף" create option; receives the trimmed query. */
  onCreateOption?: (query: string) => void
}

export function SearchableSelect<T>({
  items,
  value,
  onChange,
  getItemId,
  getItemLabel,
  renderItem,
  filterFn,
  placeholder = 'חיפוש...',
  emptyMessage = 'אין פריטים להצגה.',
  noResultsMessage = 'לא נמצאו תוצאות.',
  isLoading = false,
  disabled = false,
  inline = false,
  creatable = false,
  onCreateOption,
}: SearchableSelectProps<T>) {
  const [query, setQuery] = useState('')
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const showList = inline || isOpen

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return items
    if (filterFn) return items.filter((item) => filterFn(item, q))
    return items.filter((item) => getItemLabel(item).toLowerCase().includes(q))
  }, [items, query, filterFn, getItemLabel])

  useEffect(() => {
    if (inline) return
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [inline])

  const handleSelect = (item: T) => {
    onChange(item)
    setQuery('')
    setIsOpen(false)
  }

  const handleCreate = () => {
    const trimmed = query.trim()
    if (!trimmed) return
    onCreateOption?.(trimmed)
    setQuery('')
    setIsOpen(false)
  }

  const handleClear = () => {
    onChange(null)
    setQuery('')
    setTimeout(() => inputRef.current?.focus(), 0)
  }

  if (value) {
    return (
      <div
        className={`flex items-center justify-between gap-2 rounded-lg border border-(--color-primary)/30 bg-(--color-primary-soft) px-3 py-2.5 ${disabled ? 'opacity-60' : ''}`}
      >
        <div className="flex min-w-0 items-center gap-2 text-sm">
          <Check className="h-4 w-4 shrink-0 text-(--color-primary)" />
          <span className="truncate font-medium text-(--color-text-primary)">
            {getItemLabel(value)}
          </span>
        </div>
        {!disabled && (
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-(--color-text-muted) transition hover:bg-(--color-bg-surface) hover:text-(--color-text-primary)"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    )
  }

  const listContent = isLoading ? (
    <div className="flex items-center justify-center gap-2 px-4 py-6 text-sm text-(--color-text-muted)">
      <Loader2 className="h-4 w-4 animate-spin" />
      <span>טוען...</span>
    </div>
  ) : items.length === 0 ? (
    <p className="px-4 py-6 text-center text-sm text-(--color-text-muted)">{emptyMessage}</p>
  ) : filtered.length === 0 ? (
    creatable && query.trim() ? (
      <ul>
        <li>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={handleCreate}
            className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-(--color-text-primary) transition hover:bg-(--color-primary-soft) hover:text-(--color-primary)"
          >
            <Plus className="h-4 w-4 shrink-0 text-(--color-primary)" />
            <span>
              הוסף: <span className="font-medium">{query.trim()}</span>
            </span>
          </button>
        </li>
      </ul>
    ) : (
      <p className="px-4 py-6 text-center text-sm text-(--color-text-muted)">{noResultsMessage}</p>
    )
  ) : (
    <ul className={inline ? 'max-h-72 overflow-y-auto' : 'max-h-60 overflow-y-auto'}>
      {filtered.map((item, idx) => (
        <li key={getItemId(item)}>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => handleSelect(item)}
            className={`flex w-full items-center justify-between gap-3 px-4 py-2.5 text-sm text-(--color-text-primary) transition hover:bg-(--color-primary-soft) hover:text-(--color-primary) ${
              idx > 0 ? 'border-t border-(--color-border)' : ''
            }`}
          >
            {renderItem ? (
              renderItem(item)
            ) : (
              <span className="font-medium">{getItemLabel(item)}</span>
            )}
          </button>
        </li>
      ))}
    </ul>
  )

  if (inline) {
    return (
      <div className="flex flex-col overflow-hidden rounded-lg border border-(--color-border)">
        <div className="relative border-b border-(--color-border) bg-(--color-bg-surface)">
          <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-(--color-text-muted)" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={placeholder}
            disabled={disabled}
            className="w-full bg-transparent py-2.5 pe-3 ps-10 text-sm text-(--color-text-primary) outline-none disabled:opacity-60"
          />
        </div>
        {listContent}
      </div>
    )
  }

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-(--color-text-muted)" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setIsOpen(true)}
          placeholder={placeholder}
          disabled={disabled}
          className="w-full rounded-lg border border-(--color-border) bg-(--color-bg-surface) py-2.5 pe-3 ps-10 text-sm text-(--color-text-primary) outline-none transition focus:border-(--color-primary) focus:ring-2 focus:ring-(--color-primary-soft) disabled:opacity-60"
        />
      </div>

      {showList && (
        <div className="absolute inset-x-0 z-10 mt-1 overflow-hidden rounded-lg border border-(--color-border) bg-(--color-bg-surface) shadow-lg">
          {listContent}
        </div>
      )}
    </div>
  )
}
