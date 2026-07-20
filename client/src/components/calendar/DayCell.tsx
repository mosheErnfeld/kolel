import type { CalendarDay, SederMetaMap } from '../../types/calendar.type'
import {
  NO_LEARNING_HATCH,
  PERIOD_THEME,
  PERIOD_UNDEFINED_THEME,
  SEDER_DOT_MODIFIER,
  getSederColor,
} from '../../constants/calendarStatus'

type DayCellProps = {
  day: CalendarDay | null
  sederMap: SederMetaMap
  selected?: boolean
  onClick?: (day: CalendarDay) => void
}

export function DayCell({ day, sederMap, selected, onClick }: DayCellProps) {
  if (day === null) {
    return (
      <div
        className="min-h-16 rounded-lg border border-transparent bg-(--color-bg-app)/40"
        aria-hidden
      />
    )
  }

  const dayNum = Number(day.date.slice(8, 10))
  const isClickable = !!onClick

  let cellClass =
    'relative flex min-h-16 flex-col gap-0.5 overflow-hidden rounded-lg border p-1 text-start'
  let badge: string | null = null
  let showHatch = false

  if (day.day_type === 'undefined') {
    cellClass += ` ${PERIOD_UNDEFINED_THEME.tint}`
    badge = 'לא מוגדר'
  } else if (day.period) {
    cellClass += ` border-(--color-border) ${PERIOD_THEME[day.period.period_type].tint}`
    if (day.day_type === 'no_learning') {
      // ערוץ-שני: הגוון נשאר של התקופה, וה-hatch מבדל "אין לימודים" בלי לדרוס את זהות-התקופה.
      badge = 'אין לימודים'
      showHatch = true
    }
  } else {
    cellClass += ' border-(--color-border) bg-(--color-bg-surface)'
  }

  if (selected) {
    cellClass += ' ring-2 ring-inset ring-(--color-primary)'
  }

  if (isClickable) {
    cellClass += ' cursor-pointer transition hover:border-(--color-primary)'
  }

  return (
    <div
      role={isClickable ? 'button' : undefined}
      tabIndex={isClickable ? 0 : undefined}
      onClick={isClickable ? () => onClick(day) : undefined}
      onKeyDown={
        isClickable
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                onClick(day)
              }
            }
          : undefined
      }
      className={cellClass}
    >
      {showHatch && (
        <span className={`pointer-events-none absolute inset-0 ${NO_LEARNING_HATCH}`} aria-hidden />
      )}
      <div className="relative flex flex-1 flex-col gap-1">
        <span className="text-sm font-medium text-(--color-text-primary)">{dayNum}</span>
        {badge && (
          <span className="truncate text-[10px] leading-tight text-(--color-text-muted)">
            {badge}
          </span>
        )}
        {day.sedarim.length > 0 && (
          <div className="mt-auto flex flex-wrap items-center gap-1">
            {day.sedarim.map((s) => {
              const colorIndex = sederMap.get(s.seder_id)?.colorIndex ?? 0
              return (
                <span
                  key={s.seder_id}
                  title={sederMap.get(s.seder_id)?.name ?? `סדר #${s.seder_id}`}
                  className={`inline-block h-1.5 w-1.5 rounded-full ${getSederColor(colorIndex)} ${SEDER_DOT_MODIFIER[s.source]}`}
                />
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
