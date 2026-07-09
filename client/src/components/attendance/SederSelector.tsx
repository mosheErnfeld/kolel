import { Clock } from 'lucide-react'
import type { SederSummary } from '../../types/seder.type'
import { formatHM } from '../../utils/time'

type SederSelectorProps = {
  sedarim: SederSummary[]
  selectedId: number | null
  onSelect: (id: number) => void
}

export function SederSelector({ sedarim, selectedId, onSelect }: SederSelectorProps) {

  const active = sedarim.filter((s) => s.is_active)

  if (!active.length) {
    return (
      <p className="text-sm text-(--color-text-muted)">אין סדרים פעילים במערכת.</p>
    )
  }

  return (
    <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 scrollbar-thin">
      {active.map((seder) => {
        const isSelected = seder.id === selectedId
        return (
          <button
            key={seder.id}
            type="button"
            onClick={() => onSelect(seder.id)}
            className={[
              'flex shrink-0 items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition',
              isSelected
                ? 'border-(--color-primary) bg-(--color-primary-soft) text-(--color-primary)'
                : 'border-(--color-border) bg-(--color-bg-surface) text-(--color-text-secondary) hover:border-(--color-primary)/40 hover:bg-(--color-primary-soft)',
            ].join(' ')}
          >
            <span>{seder.name}</span>
            <span className="flex items-center gap-1 text-xs opacity-70">
              <Clock className="h-3.5 w-3.5" />
              {formatHM(seder.start_time)}–{formatHM(seder.end_time)}
            </span>
          </button>
        )
      })}
    </div>
  )
}
