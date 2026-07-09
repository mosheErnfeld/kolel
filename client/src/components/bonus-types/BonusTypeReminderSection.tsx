import { useMemo } from 'react'
import type {
  UseFormRegister,
  UseFormWatch,
  UseFormSetValue,
  FieldErrors,
} from 'react-hook-form'
import { FormField } from '../ui/FormField'
import { Switch } from '../ui/Switch'
import { formInputClass } from '../ui/formStyles'
import {
  dayOfWeekLabel,
  getPeriodTargetOptions,
  periodTargetFormHint,
  periodTargetFormLabel,
  reminderDayFormLabel,
  shortMonthReminderDayHint,
  streamEnabledLabel,
} from '../../utils/reminderLabels'
import type { BonusFrequency } from '../../types/bonus.type'
import type { BonusTypeFormValues } from '../../types/bonusType.type'

type BonusTypeReminderSectionProps = {
  register: UseFormRegister<BonusTypeFormValues>
  watch: UseFormWatch<BonusTypeFormValues>
  setValue: UseFormSetValue<BonusTypeFormValues>
  errors: FieldErrors<BonusTypeFormValues>
  /**
   * תדירות ה-bonus — קובעת איך מציגים `reminder_day` ו-labels של `period_target`:
   *  - `'weekly'` → 7 כפתורי ימי-שבוע (ראשון..שבת), תוויות "השבוע ...".
   *  - `'monthly'` → input מספרי 1-31, תוויות "החודש ...".
   */
  frequency: BonusFrequency
}

const WEEKDAY_INDEXES = [0, 1, 2, 3, 4, 5, 6] as const

/**
 * סקציית הגדרת תזכורת בעת יצירת בונוס חדש. מוצגת כאשר
 * `frequency` הוא `weekly` או `monthly`.
 */
export function BonusTypeReminderSection({
  register,
  watch,
  setValue,
  errors,
  frequency,
}: BonusTypeReminderSectionProps) {
  const enabled = watch('reminder_enabled')
  const periodTarget = watch('reminder_period_target')
  const reminderDay = watch('reminder_day')

  const isWeekly = frequency === 'weekly'
  const periodOptions = useMemo(() => getPeriodTargetOptions(frequency), [frequency])
  const showLongMonthHint = !isWeekly && enabled && Number(reminderDay) >= 29

  return (
    <div className="flex flex-col gap-4 rounded-lg border border-(--color-border) bg-(--color-bg-app) p-3">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-(--color-text-secondary)">
          {streamEnabledLabel(enabled)}
        </span>
        <Switch
          checked={enabled}
          onChange={(next) =>
            setValue('reminder_enabled', next, { shouldDirty: true })
          }
          aria-label={streamEnabledLabel(enabled)}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-(--color-text-secondary)">
          {periodTargetFormLabel()}
        </span>
        <div className="flex gap-2">
          {periodOptions.map((opt) => {
            const active = periodTarget === opt.value
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() =>
                  setValue('reminder_period_target', opt.value, { shouldDirty: true })
                }
                disabled={!enabled}
                className={`flex-1 rounded-lg border py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${
                  active
                    ? 'border-(--color-primary) bg-(--color-primary-soft) text-(--color-primary-hover)'
                    : 'border-(--color-border) bg-(--color-bg-surface) text-(--color-text-secondary) hover:border-(--color-primary)'
                }`}
              >
                {opt.label}
              </button>
            )
          })}
        </div>
        <p className="text-xs text-(--color-text-muted)">{periodTargetFormHint(frequency)}</p>
      </div>

      {isWeekly ? (
        <FormField label={reminderDayFormLabel(frequency)} error={errors.reminder_day}>
          <div className="flex flex-wrap gap-1.5">
            {WEEKDAY_INDEXES.map((day) => {
              const active = Number(reminderDay) === day
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() =>
                    setValue('reminder_day', day, {
                      shouldDirty: true,
                      shouldValidate: true,
                    })
                  }
                  disabled={!enabled}
                  className={`flex-1 min-w-[58px] rounded-lg border py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${
                    active
                      ? 'border-(--color-primary) bg-(--color-primary-soft) text-(--color-primary-hover)'
                      : 'border-(--color-border) bg-(--color-bg-surface) text-(--color-text-secondary) hover:border-(--color-primary)'
                  }`}
                >
                  {dayOfWeekLabel(day)}
                </button>
              )
            })}
          </div>
          {/* register hidden כדי לשמור על RHF state + ולידציה */}
          <input
            type="hidden"
            {...register('reminder_day', {
              valueAsNumber: true,
              min: { value: 0, message: 'יום חייב להיות בין 0 ל-6' },
              max: { value: 6, message: 'יום חייב להיות בין 0 ל-6' },
            })}
          />
        </FormField>
      ) : (
        <FormField label={reminderDayFormLabel(frequency)} error={errors.reminder_day}>
          <input
            type="number"
            min={1}
            max={31}
            disabled={!enabled}
            className={`${formInputClass} disabled:cursor-not-allowed disabled:opacity-60`}
            {...register('reminder_day', {
              valueAsNumber: true,
              min: { value: 1, message: 'יום חייב להיות בין 1 ל-31' },
              max: { value: 31, message: 'יום חייב להיות בין 1 ל-31' },
            })}
          />
          {showLongMonthHint && (
            <span className="text-xs text-(--color-text-muted)">
              {shortMonthReminderDayHint()}
            </span>
          )}
        </FormField>
      )}
    </div>
  )
}
