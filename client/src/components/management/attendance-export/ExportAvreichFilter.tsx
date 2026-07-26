import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { AccordionItem } from '../../ui/AccordionItem'

type Props = {
  avreichim: { avreich_id: number; name: string }[]
  value: number[] | null
  onChange: (value: number[] | null) => void
}

export function ExportAvreichFilter({ avreichim, value, onChange }: Props) {
  const [query, setQuery] = useState('')
  const total = avreichim.length

  const selectedIds = value ?? avreichim.map((a) => a.avreich_id)
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return avreichim
    return avreichim.filter((a) => a.name.toLowerCase().includes(q))
  }, [avreichim, query])

  const summary =
    value === null
      ? `כל האברכים (${total})`
      : value.length === 0
        ? 'לא נבחרו אברכים'
        : `${value.length} מתוך ${total} נבחרו`

  const toggle = (id: number) => {
    const next = selectedSet.has(id)
      ? selectedIds.filter((x) => x !== id)
      : [...selectedIds, id]
    onChange(next.length === total ? null : next)
  }

  return (
    <AccordionItem title="אברכים" description={summary}>
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-(--color-text-muted)" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="חיפוש אברך..."
              className="w-full rounded-lg border border-(--color-border) bg-(--color-bg-surface) py-2 pe-3 ps-9 text-sm text-(--color-text-primary) outline-none transition focus:border-(--color-primary) focus:ring-2 focus:ring-(--color-primary-soft)"
            />
          </div>
          <button
            type="button"
            onClick={() => onChange(null)}
            className="rounded-lg border border-(--color-border) bg-(--color-bg-surface) px-3 py-2 text-xs text-(--color-text-secondary) transition hover:bg-(--color-primary-soft) hover:text-(--color-primary)"
          >
            בחר הכל
          </button>
          <button
            type="button"
            onClick={() => onChange([])}
            className="rounded-lg border border-(--color-border) bg-(--color-bg-surface) px-3 py-2 text-xs text-(--color-text-secondary) transition hover:bg-(--color-primary-soft) hover:text-(--color-primary)"
          >
            נקה
          </button>
        </div>

        <div className="flex items-center justify-between text-xs text-(--color-text-muted)">
          <span>
            נבחרו {selectedIds.length} מתוך {total}
          </span>
          {query && <span>תוצאות חיפוש: {filtered.length}</span>}
        </div>

        <div className="max-h-64 overflow-y-auto rounded-lg border border-(--color-border)">
          {filtered.length === 0 ? (
            <p className="px-4 py-6 text-center text-sm text-(--color-text-muted)">
              {total === 0 ? 'אין אברכים בדוח.' : 'לא נמצאו תוצאות.'}
            </p>
          ) : (
            <ul className="divide-y divide-(--color-border)">
              {filtered.map((a) => (
                <li key={a.avreich_id}>
                  <label className="flex cursor-pointer items-center gap-3 px-4 py-2.5 text-sm text-(--color-text-primary) transition hover:bg-(--color-primary-soft)">
                    <input
                      type="checkbox"
                      checked={selectedSet.has(a.avreich_id)}
                      onChange={() => toggle(a.avreich_id)}
                      className="h-4 w-4 rounded border-(--color-border)"
                    />
                    <span className="flex-1 truncate font-medium">{a.name}</span>
                  </label>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </AccordionItem>
  )
}
