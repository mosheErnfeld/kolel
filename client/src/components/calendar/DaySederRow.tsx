import {
  Controller,
  useWatch,
  type Control,
  type UseFormRegister,
} from 'react-hook-form'
import type {
  DayFormValues,
  SederFormMode,
  SederFormRow,
} from '../../types/calendar.type'
import { getSederColor } from '../../constants/calendarStatus'
import { formatHM } from '../../utils/time'
import { formInputClass } from '../ui/formStyles'
import { SederHoursToggle } from './SederHoursToggle'

type DaySederRowProps = {
  control: Control<DayFormValues>
  register: UseFormRegister<DayFormValues>
  index: number
  row: SederFormRow
}

const IDLE_CHIP =
  'border-(--color-border) bg-(--color-bg-surface) text-(--color-text-secondary) hover:bg-(--color-primary-soft)'
const ACTIVE_CHIP =
  'border-(--color-primary) bg-(--color-primary-soft) text-(--color-text-primary)'

type ModeOption = { value: SederFormMode; label: string }

function modeOptionsFor(source: SederFormRow['source']): ModeOption[] {
  if (source === 'not_operating') {
    return [
      { value: 'default', label: 'ברירת-מחדל' },
      { value: 'custom', label: 'שעות מותאמות' },
    ]
  }
  return [
    { value: 'default', label: 'ברירת-מחדל' },
    { value: 'canceled', label: 'מבוטל' },
    { value: 'custom', label: 'שעות מותאמות' },
  ]
}

export function DaySederRow({ control, register, index, row }: DaySederRowProps) {
  const mode = useWatch({ control, name: `sedarim.${index}.mode` }) ?? row.mode
  const hoursMode =
    useWatch({ control, name: `sedarim.${index}.hoursMode` }) ?? row.hoursMode
  const isCanceled = mode === 'canceled'
  const isCustom = mode === 'custom'

  let dotClass = `inline-block h-2.5 w-2.5 shrink-0 rounded-full ${getSederColor(row.colorIndex)}`
  if (isCanceled) dotClass += ' opacity-30'
  if (isCustom) {
    dotClass += ' ring-2 ring-offset-1 ring-(--color-primary)'
  }

  // מקורות שבלי override הסדר לא פועל: not_operating (מחוץ לתבנית) + off_pattern (override על יום מחוץ לתבנית)
  const baseNotOperating =
    row.source === 'not_operating' || row.source === 'off_pattern'
  const isNotOperating = !isCanceled && !isCustom && baseNotOperating

  let nameClass = 'text-sm text-(--color-text-primary)'
  if (isCanceled) {
    nameClass = 'text-sm text-(--color-text-muted) line-through'
  } else if (isNotOperating) {
    nameClass = 'text-sm text-(--color-text-muted)'
  }

  const statusLabel = isCanceled
    ? 'בוטל היום'
    : isCustom
      ? 'שעות מותאמות'
      : isNotOperating
        ? 'לא פועל'
        : 'קבוע'

  const options = modeOptionsFor(row.source)

  return (
    <li className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className={dotClass} aria-hidden />
        <span className={`min-w-0 flex-1 truncate ${nameClass}`}>{row.name}</span>
        {row.start_time && row.end_time && (
          <span className="shrink-0 text-xs tabular-nums text-(--color-text-secondary)">
            {formatHM(row.start_time)}-{formatHM(row.end_time)}
          </span>
        )}
        {isNotOperating ? (
          <span className="shrink-0 text-xs text-(--color-text-muted)">לא פועל</span>
        ) : (
          <span className="shrink-0 rounded-full border px-2 py-0.5 text-xs text-(--color-text-secondary)">
            {statusLabel}
          </span>
        )}
      </div>

      <Controller
        control={control}
        name={`sedarim.${index}.mode`}
        render={({ field }) => (
          <div
            dir="rtl"
            role="radiogroup"
            aria-label={`מצב סדר ${row.name}`}
            className="flex flex-wrap gap-1.5"
          >
            {options.map((opt) => {
              const active = field.value === opt.value
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => field.onChange(opt.value)}
                  onBlur={field.onBlur}
                  className={`inline-flex items-center justify-center rounded-lg border px-2.5 py-1 text-xs font-medium transition ${active ? ACTIVE_CHIP : IDLE_CHIP}`}
                >
                  {opt.label}
                </button>
              )
            })}
          </div>
        )}
      />

      {isCustom && (
        <div className="flex flex-col gap-2 rounded-lg border border-(--color-border) bg-(--color-bg-app) p-2">
          <Controller
            control={control}
            name={`sedarim.${index}.hoursMode`}
            render={({ field }) => (
              <SederHoursToggle value={field.value} onChange={field.onChange} />
            )}
          />
          {hoursMode === 'absolute' ? (
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex min-w-0 flex-1 flex-col gap-1 text-xs text-(--color-text-secondary)">
                התחלה
                <input
                  type="time"
                  dir="ltr"
                  className={formInputClass}
                  {...register(`sedarim.${index}.start_time_input`)}
                />
              </label>
              <label className="flex min-w-0 flex-1 flex-col gap-1 text-xs text-(--color-text-secondary)">
                סיום
                <input
                  type="time"
                  dir="ltr"
                  className={formInputClass}
                  {...register(`sedarim.${index}.end_time_input`)}
                />
              </label>
            </div>
          ) : (
            <div className="flex flex-col gap-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <label className="flex min-w-0 flex-1 flex-col gap-1 text-xs text-(--color-text-secondary)">
                  התחלה (דקות)
                  <input
                    type="number"
                    dir="ltr"
                    className={formInputClass}
                    {...register(`sedarim.${index}.start_offset_minutes`)}
                  />
                </label>
                <label className="flex min-w-0 flex-1 flex-col gap-1 text-xs text-(--color-text-secondary)">
                  סיום (דקות)
                  <input
                    type="number"
                    dir="ltr"
                    className={formInputClass}
                    {...register(`sedarim.${index}.end_offset_minutes`)}
                  />
                </label>
              </div>
              <p className="text-xs text-(--color-text-muted)">
                דקות מול שעת-הבסיס
              </p>
            </div>
          )}
        </div>
      )}
    </li>
  )
}
