import { WEEK_DAY_LABEL, WEEK_DAY_ORDER } from '../../../constants/calendarStatus'
import type { PatternDays, WeekDayKey } from '../../../types/calendar.type'

type SederActivityDaysStripProps = {
  value: PatternDays
  onChange?: (next: PatternDays) => void
  disabled?: boolean
  dayNotes?: Partial<Record<WeekDayKey, string>>
  size?: 'sm' | 'md'
}

const SIZE_CLASS: Record<'sm' | 'md', string> = {
  sm: 'h-7 w-7 text-sm',
  md: 'h-10 w-10 text-base',
}

const CELL_BASE =
  'inline-flex items-center justify-center rounded-md border transition'

const CELL_STATE_CLASS: Record<'on' | 'off', string> = {
  on: 'border-(--color-primary) bg-(--color-primary-soft) font-semibold text-(--color-primary)',
  off: 'border-(--color-border) bg-(--color-bg-surface) text-(--color-text-muted)',
}

const CELL_INTERACTIVE =
  'cursor-pointer hover:border-(--color-primary) disabled:cursor-not-allowed disabled:opacity-60'

const NOTE_CLASS =
  'h-4 text-xs tabular-nums text-(--color-text-secondary)'

export function SederActivityDaysStrip({
  value,
  onChange,
  disabled,
  dayNotes,
  size = 'sm',
}: SederActivityDaysStripProps) {
  return (
    <div className="flex items-start gap-1.5">
      {WEEK_DAY_ORDER.map((key: WeekDayKey) => {
        const on = value[key]
        const note = dayNotes?.[key]
        const cellClass = `${CELL_BASE} ${SIZE_CLASS[size]} ${CELL_STATE_CLASS[on ? 'on' : 'off']}`

        return (
          <div key={key} className="flex flex-col items-center">
            {onChange ? (
              <button
                type="button"
                disabled={disabled}
                onClick={() => onChange({ ...value, [key]: !value[key] })}
                className={`${cellClass} ${CELL_INTERACTIVE}`}
              >
                {WEEK_DAY_LABEL[key]}
              </button>
            ) : (
              <span className={cellClass}>{WEEK_DAY_LABEL[key]}</span>
            )}
            <span className={NOTE_CLASS}>{note ?? ''}</span>
          </div>
        )
      })}
    </div>
  )
}
