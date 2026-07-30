import type { ReactNode } from 'react'
import type { SederLegendItem, SederMetaMap } from '../../types/calendar.type'
import { getSederColor } from '../../constants/calendarStatus'

type SederLegendProps = {
  sederMap: SederMetaMap
  openSederId: number | null
  onSelect: (sederId: number) => void
  renderPopover: (seder: SederLegendItem) => ReactNode
}

export function SederLegend({
  sederMap,
  openSederId,
  onSelect,
  renderPopover,
}: SederLegendProps) {
  if (sederMap.size === 0) return null

  return (
    <div className="flex flex-wrap items-center gap-3" aria-label="מקרא סדרים">
      {[...sederMap.entries()].map(([id, { name, colorIndex }]) => (
        <div key={id} className="relative">
          <button
            type="button"
            aria-haspopup="dialog"
            aria-expanded={openSederId === id}
            onClick={() => onSelect(id)}
            className="flex items-center gap-1.5 rounded-md px-1 py-0.5 text-sm text-(--color-text-secondary) transition hover:bg-(--color-primary-soft) hover:text-(--color-text-primary)"
          >
            <span
              className={`inline-block h-3 w-3 rounded-sm ${getSederColor(colorIndex)}`}
              aria-hidden
            />
            <span>{name}</span>
          </button>
          {openSederId === id ? renderPopover({ id, name, colorIndex }) : null}
        </div>
      ))}
    </div>
  )
}
