import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'
import type { SederLegendItem, SederMetaMap } from '../../types/calendar.type'
import { SederLegend } from './SederLegend'

type CalendarHeaderProps = {
  monthLabel: string
  sederMap: SederMetaMap
  onPrev: () => void
  onNext: () => void
  onToday: () => void
  openSederId: number | null
  onSelectSeder: (sederId: number) => void
  renderSederPopover: (seder: SederLegendItem) => ReactNode
}

export function CalendarHeader({
  monthLabel,
  sederMap,
  onPrev,
  onNext,
  onToday,
  openSederId,
  onSelectSeder,
  renderSederPopover,
}: CalendarHeaderProps) {
  const navBtn =
    'inline-flex h-9 w-9 items-center justify-center rounded-lg border border-(--color-border) bg-(--color-bg-surface) text-(--color-text-secondary) transition hover:bg-(--color-primary-soft) hover:text-(--color-primary)'

  return (
    <div className="flex flex-wrap items-center gap-2">
      <h1 className="text-xl font-semibold text-(--color-text-primary)">{monthLabel}</h1>
      <button
        type="button"
        onClick={onToday}
        className="rounded-lg border border-(--color-border) bg-(--color-bg-surface) px-3 h-9 text-sm text-(--color-text-secondary) transition hover:bg-(--color-primary-soft)"
      >
        היום
      </button>
      <div className="flex items-center gap-1">
        {/* RTL: ChevronRight = חודש קודם (ימין), ChevronLeft = חודש הבא (שמאל) */}
        <button type="button" onClick={onPrev} className={navBtn} aria-label="חודש קודם">
          <ChevronRight className="h-4 w-4" />
        </button>
        <button type="button" onClick={onNext} className={navBtn} aria-label="חודש הבא">
          <ChevronLeft className="h-4 w-4" />
        </button>
      </div>
      <div className="ms-auto">
        <SederLegend
          sederMap={sederMap}
          openSederId={openSederId}
          onSelect={onSelectSeder}
          renderPopover={renderSederPopover}
        />
      </div>
    </div>
  )
}
