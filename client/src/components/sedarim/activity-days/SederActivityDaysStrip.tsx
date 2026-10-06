import { WEEK_DAY_LABEL, WEEK_DAY_ORDER } from '../../../constants/calendarStatus'
import type { PatternDays, WeekDayKey } from '../../../types/calendar.type'

type SederActivityDaysStripProps = {
  value: PatternDays
  onChange: (next: PatternDays) => void
  disabled?: boolean
}

const CELL_BASE =
  'inline-flex h-10 w-10 items-center justify-center rounded-md border text-base transition'

const CELL_STATE_CLASS: Record<'on' | 'off', string> = {
  on: 'border-(--color-primary) bg-(--color-primary-soft) font-semibold text-(--color-primary)',
  off: 'border-(--color-border) bg-(--color-bg-surface) text-(--color-text-muted)',
}

const CELL_INTERACTIVE = 'cursor-pointer hover:border-(--color-primary)'
const CELL_DISABLED = 'cursor-not-allowed opacity-60'

export function SederActivityDaysStrip({
  value,
  onChange,
  disabled = false,
}: SederActivityDaysStripProps) {
  return (
    <div className="flex items-center gap-1.5">
      {WEEK_DAY_ORDER.map((key: WeekDayKey) => {
        const on = value[key]
        return (
          <button
            key={key}
            type="button"
            disabled={disabled}
            onClick={() => onChange({ ...value, [key]: !value[key] })}
            className={`${CELL_BASE} ${CELL_STATE_CLASS[on ? 'on' : 'off']} ${disabled ? CELL_DISABLED : CELL_INTERACTIVE}`}
          >
            {WEEK_DAY_LABEL[key]}
          </button>
        )
      })}
    </div>
  )
}
