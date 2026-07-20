import type { ReactNode } from 'react'
import type { CalendarPeriodRef } from '../../types/calendar.type'
import type { PeriodSegment } from '../../utils/calendarHelpers'
import {
  PERIOD_THEME,
  PERIOD_UNDEFINED_THEME,
} from '../../constants/calendarStatus'

type PeriodBarProps = {
  segments: PeriodSegment[]
  openPeriodId: number | null
  openGapKey: string | null
  onSelect: (period: CalendarPeriodRef) => void
  onCreateFromGap: (seg: PeriodSegment) => void
  renderPopover: (period: CalendarPeriodRef) => ReactNode
}

export function PeriodBar({
  segments,
  openPeriodId,
  openGapKey,
  onSelect,
  onCreateFromGap,
  renderPopover,
}: PeriodBarProps) {
  if (segments.length === 0) return null

  return (
    <div
      dir="rtl"
      className="flex flex-wrap gap-2"
      role="list"
      aria-label="תקופות בחודש"
    >
      {segments.map((seg) => {
        const period = seg.period
        const label = period === null ? 'לא מוגדר' : period.name
        const theme =
          period === null
            ? PERIOD_UNDEFINED_THEME
            : PERIOD_THEME[period.period_type]
        const chipClass = theme.chip
        const dotClass = theme.dot

        if (period === null) {
          const gapKey = `${seg.from}-${seg.to}`
          return (
            <div
              key={gapKey}
              role="listitem"
            >
              <button
                type="button"
                aria-haspopup="dialog"
                aria-expanded={openGapKey === gapKey}
                onClick={() => onCreateFromGap(seg)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition hover:opacity-90 ${chipClass}`}
              >
                <span
                  className={`inline-block h-1.5 w-1.5 shrink-0 rounded-full ${dotClass}`}
                  aria-hidden
                />
                <span>
                  {label} - {seg.dayCount} ימים
                </span>
              </button>
            </div>
          )
        }

        return (
          <div
            key={`${seg.from}-${seg.to}`}
            role="listitem"
            className="relative"
          >
            <button
              type="button"
              aria-haspopup="dialog"
              aria-expanded={openPeriodId === period.id}
              onClick={() => onSelect(period)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition hover:opacity-90 ${chipClass}`}
            >
              <span
                className={`inline-block h-1.5 w-1.5 shrink-0 rounded-full ${dotClass}`}
                aria-hidden
              />
              <span>
                {label} - {seg.dayCount} ימים
              </span>
            </button>
            {openPeriodId === period.id ? renderPopover(period) : null}
          </div>
        )
      })}
    </div>
  )
}
