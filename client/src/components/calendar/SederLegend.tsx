import type { SederMetaMap } from '../../types/calendar.type'
import { getSederColor } from '../../constants/calendarStatus'

type SederLegendProps = {
  sederMap: SederMetaMap
}

export function SederLegend({ sederMap }: SederLegendProps) {
  if (sederMap.size === 0) return null

  return (
    <div className="flex flex-wrap items-center gap-3" aria-label="מקרא סדרים">
      {[...sederMap.entries()].map(([id, { name, colorIndex }]) => (
        <div key={id} className="flex items-center gap-1.5 text-sm text-(--color-text-secondary)">
          <span
            className={`inline-block h-3 w-3 rounded-sm ${getSederColor(colorIndex)}`}
            aria-hidden
          />
          <span>{name}</span>
        </div>
      ))}
    </div>
  )
}
