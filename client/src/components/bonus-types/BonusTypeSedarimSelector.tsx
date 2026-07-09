import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import type { SederSummary } from '../../types/seder.type'

type BonusTypeSedarimSelectorProps = {
  sedarim: SederSummary[]
  value: number[]
  onChange: (ids: number[]) => void
  /** סדרים שיש להם דיווחים לבונוס הזה — יוצגו עם תג "יש דיווחים" */
  sedarimWithReports?: number[]
}

export function BonusTypeSedarimSelector({
  sedarim,
  value,
  onChange,
  sedarimWithReports,
}: BonusTypeSedarimSelectorProps) {
  const reportsSet = useMemo(
    () => new Set(sedarimWithReports ?? []),
    [sedarimWithReports],
  )
  const [query, setQuery] = useState('')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return sedarim
    return sedarim.filter((s) => s.name.toLowerCase().includes(q))
  }, [sedarim, query])

  const selectedSet = useMemo(() => new Set(value), [value])

  const toggle = (id: number) => {
    if (selectedSet.has(id)) {
      onChange(value.filter((v) => v !== id))
    } else {
      onChange([...value, id])
    }
  }

  const selectAll = () => onChange(filtered.map((s) => s.id))
  const clearAll = () => onChange([])

  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs text-(--color-text-secondary)">
        בחר לאילו סדרים בונוס זה זמין. אם לא נבחר אף סדר — הבונוס לא יוצג בשום סדר.
      </p>

      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-(--color-text-muted)" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="חיפוש סדר..."
            className="w-full rounded-lg border border-(--color-border) bg-(--color-bg-surface) py-2 pe-3 ps-9 text-sm text-(--color-text-primary) outline-none transition focus:border-(--color-primary) focus:ring-2 focus:ring-(--color-primary-soft)"
          />
        </div>
        <button
          type="button"
          onClick={selectAll}
          className="rounded-lg border border-(--color-border) bg-(--color-bg-surface) px-3 py-2 text-xs text-(--color-text-secondary) transition hover:bg-(--color-primary-soft) hover:text-(--color-primary)"
        >
          בחר הכל
        </button>
        <button
          type="button"
          onClick={clearAll}
          className="rounded-lg border border-(--color-border) bg-(--color-bg-surface) px-3 py-2 text-xs text-(--color-text-secondary) transition hover:bg-(--color-primary-soft) hover:text-(--color-primary)"
        >
          נקה
        </button>
      </div>

      <div className="flex items-center justify-between text-xs text-(--color-text-muted)">
        <span>
          נבחרו {value.length} מתוך {sedarim.length}
        </span>
        {query && (
          <span>
            תוצאות חיפוש: {filtered.length}
          </span>
        )}
      </div>

      <div className="max-h-64 overflow-y-auto rounded-lg border border-(--color-border)">
        {filtered.length === 0 ? (
          <p className="px-4 py-6 text-center text-sm text-(--color-text-muted)">
            {sedarim.length === 0 ? 'אין סדרים במערכת.' : 'לא נמצאו תוצאות.'}
          </p>
        ) : (
          <ul className="divide-y divide-(--color-border)">
            {filtered.map((seder) => {
              const isChecked = selectedSet.has(seder.id)
              const hasReports = reportsSet.has(seder.id)
              return (
                <li key={seder.id}>
                  <label className="flex cursor-pointer items-center gap-3 px-4 py-2.5 text-sm text-(--color-text-primary) transition hover:bg-(--color-primary-soft)">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => toggle(seder.id)}
                      className="h-4 w-4 rounded border-(--color-border)"
                    />
                    <span className="flex-1 truncate font-medium">{seder.name}</span>
                    {hasReports && (
                      <span className="rounded bg-(--color-primary-soft) px-1.5 py-0.5 text-xs text-(--color-primary)">
                        יש דיווחים
                      </span>
                    )}
                    <span className="text-xs text-(--color-text-muted)">
                      {seder.start_time?.slice(0, 5)}-{seder.end_time?.slice(0, 5)}
                    </span>
                  </label>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
