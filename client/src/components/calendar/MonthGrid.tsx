import type { CalendarDay, SederMetaMap } from '../../types/calendar.type'
import { DayCell } from './DayCell'

const WEEKDAY_LABELS = ["א'", "ב'", "ג'", "ד'", "ה'", "ו'", "ש'"] as const

type MonthGridProps = {
  weeks: (CalendarDay | null)[][]
  sederMap: SederMetaMap
  selectedDate?: string | null
  onDayClick?: (day: CalendarDay) => void
}

export function MonthGrid({
  weeks,
  sederMap,
  selectedDate,
  onDayClick,
}: MonthGridProps) {
  return (
    <div dir="rtl" className="flex flex-col gap-1.5">
      <div className="grid grid-cols-7 gap-1 border-b border-(--color-border) pb-1">
        {WEEKDAY_LABELS.map((label) => (
          <div
            key={label}
            className="text-center text-xs font-semibold text-(--color-text-secondary)"
          >
            {label}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {weeks.flatMap((week, wi) =>
          week.map((day, di) => (
            <DayCell
              key={day?.date ?? `blank-${wi}-${di}`}
              day={day}
              sederMap={sederMap}
              selected={day?.date === selectedDate}
              onClick={onDayClick}
            />
          )),
        )}
      </div>
    </div>
  )
}
