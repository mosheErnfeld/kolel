import { useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { ErrorPanel } from '../ui/ErrorPanel'
import { FormField } from '../ui/FormField'
import { formInputClass } from '../ui/formStyles'
import {
  useCreateScheduleEntryMutation,
  useUpdateScheduleEntryMutation,
} from '../../react-query/reminders'
import { ApiError } from '../../api/apiError'
import {
  addScheduleFormTitle,
  dayOfWeekLabel,
  editEffectiveFromLockedHint,
  formatWeekPreview,
  getPeriodTargetOptions,
  periodTargetFormHint,
  periodTargetFormLabel,
  reminderDayFormLabel,
  shortMonthReminderDayHint,
} from '../../utils/reminderLabels'
import { getWeekStart, todayISO } from '../../utils/time'
import type { BonusFrequency } from '../../types/bonus.type'
import type {
  ReminderScheduleEntry,
  CreateScheduleEntryPayload,
  ReminderPeriodTarget,
  UpdateScheduleEntryPayload,
} from '../../types/reminder.type'

type ScheduleEntryFormProps = {
  mode: 'create' | 'edit'
  streamId: number
  /**
   * תדירות ה-bonus של ה-stream — קובעת איך מציגים `reminder_day` ואיך
   * נבחר `effective_from`:
   *  - `'weekly'` → 7 segmented buttons (ראשון..שבת), default 4 (חמישי). תאריך התחלה דרך `<input type="date">` + preview.
   *  - אחר (`'monthly'`, ones streams = `null`) → input number 1-31. תאריך התחלה: year+month → YYYY-MM-01.
   */
  frequency: BonusFrequency | null
  initial?: ReminderScheduleEntry
  /** רשימת `effective_from` קיימים — לחישוב default חכם ב-create (next period after latest). */
  existingEffectiveFroms?: string[]
  onSuccess: () => void
  onCancel: () => void
}

/**
 * `effective_from` מחולק פנימית ל-monthly/ones (year+month) ול-weekly (date).
 * ב-submit מאחדים בחזרה למחרוזת `YYYY-MM-DD`.
 */
type FormValues = {
  year: number
  month: number
  effective_from: string
  reminder_day: number
  period_target: ReminderPeriodTarget
  note: string
}

const WEEKDAY_INDEXES = [0, 1, 2, 3, 4, 5, 6] as const

function reminderDayDefault(frequency: BonusFrequency | null): number {
  return frequency === 'weekly' ? 4 : 25
}

/**
 * Default חכם ל-create: התקופה שאחרי הרשומה האחרונה הקיימת.
 * מקטין סיכוי ל-`SCHEDULE_PERIOD_EXISTS` מקליק טבעי של "+ הוסף".
 *
 * TZ-safe: monthly עובד על strings בלבד; weekly משתמש ב-`T12:00:00Z` anchor.
 */
function computeNextEffectiveFromDefault(
  existing: string[] | undefined,
  frequency: BonusFrequency | null,
): string {
  const today = todayISO()
  if (!existing || existing.length === 0) {
    if (frequency === 'weekly') return getWeekStart(today)
    return `${today.slice(0, 7)}-01`
  }

  // YYYY-MM-DD ממויין לקסיקוגרפית = ממויין כרונולוגית.
  const latest = existing.slice().sort()[existing.length - 1]!

  if (frequency === 'weekly') {
    // השרת snap-ר ל-ראשון של השבוע, אבל גם אנחנו נסנכרן כדי שה-preview יהיה צפוי.
    const d = new Date(`${latest}T12:00:00Z`)
    d.setUTCDate(d.getUTCDate() + 7)
    const yyyy = d.getUTCFullYear()
    const mm = String(d.getUTCMonth() + 1).padStart(2, '0')
    const dd = String(d.getUTCDate()).padStart(2, '0')
    return `${yyyy}-${mm}-${dd}`
  }

  // monthly/ones — "חודש הבא" על YYYY-MM-01 בעזרת string-split (TZ-irrelevant).
  const [yStr, mStr] = latest.split('-')
  let y = Number(yStr)
  let m = Number(mStr) + 1
  if (m > 12) {
    m = 1
    y += 1
  }
  return `${y}-${String(m).padStart(2, '0')}-01`
}

export function ScheduleEntryForm({
  mode,
  streamId,
  frequency,
  initial,
  existingEffectiveFroms,
  onSuccess,
  onCancel,
}: ScheduleEntryFormProps) {
  const createMutation = useCreateScheduleEntryMutation()
  const updateMutation = useUpdateScheduleEntryMutation()

  const isWeekly = frequency === 'weekly'

  const initialEffectiveFrom = useMemo(() => {
    if (initial) return initial.effective_from
    return computeNextEffectiveFromDefault(existingEffectiveFroms, frequency)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initial?.effective_from, frequency])

  const [defaultYear, defaultMonth] = useMemo(() => {
    const [y, m] = initialEffectiveFrom.split('-')
    return [Number(y), Number(m)]
  }, [initialEffectiveFrom])

  const periodOptions = useMemo(() => getPeriodTargetOptions(frequency), [frequency])

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<FormValues>({
    defaultValues: {
      year: defaultYear,
      month: defaultMonth,
      effective_from: initialEffectiveFrom,
      reminder_day: initial?.reminder_day ?? reminderDayDefault(frequency),
      period_target: initial?.period_target ?? 'current',
      note: initial?.note ?? '',
    },
  })

  const isPeriodDisabled = mode === 'edit'
  const mutation = mode === 'create' ? createMutation : updateMutation
  const dayWatch = watch('reminder_day')
  const periodTargetWatch = watch('period_target')
  const effectiveFromWatch = watch('effective_from')
  const weekPreview = useMemo(
    () => (isWeekly && effectiveFromWatch ? formatWeekPreview(effectiveFromWatch) : null),
    [isWeekly, effectiveFromWatch],
  )

  const onSubmit = async (values: FormValues) => {
    clearErrors()
    try {
      if (mode === 'create') {
        const effectiveFrom = isWeekly
          ? values.effective_from
          : `${values.year}-${String(values.month).padStart(2, '0')}-01`
        const payload: CreateScheduleEntryPayload = {
          effective_from: effectiveFrom,
          reminder_day: Number(values.reminder_day),
          period_target: values.period_target,
          note: values.note.trim() || undefined,
        }
        await createMutation.mutateAsync({ streamId, payload })
      } else if (initial) {
        const payload: UpdateScheduleEntryPayload = {
          reminder_day: Number(values.reminder_day),
          period_target: values.period_target,
          note: values.note.trim() || undefined,
        }
        await updateMutation.mutateAsync({
          streamId,
          scheduleId: initial.id,
          payload,
        })
      }
      onSuccess()
    } catch (err) {
      if (err instanceof ApiError && err.fields) {
        Object.entries(err.fields).forEach(([field, message]) => {
          setError(field as keyof FormValues, { message: String(message) })
        })
      }
    }
  }

  const submissionError = mutation.error as ApiError | null
  const generalError =
    submissionError && !submissionError.fields ? submissionError.message : null

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
      <h4 className="text-sm font-semibold text-(--color-text-primary)">
        {mode === 'create' ? addScheduleFormTitle(frequency) : 'ערוך הגדרה'}
      </h4>

      {isWeekly ? (
        <FormField
          label="תאריך תחילה"
          error={errors.effective_from}
          required
        >
          <input
            type="date"
            disabled={isPeriodDisabled}
            className={`${formInputClass} w-full disabled:cursor-not-allowed disabled:opacity-60`}
            {...register('effective_from', {
              required: 'שדה חובה',
            })}
          />
          {weekPreview && (
            <p className="text-xs text-(--color-text-muted)">
              ייבחר השבוע: {weekPreview}
            </p>
          )}
          {isPeriodDisabled && (
            <p className="text-xs text-(--color-text-muted)">{editEffectiveFromLockedHint()}</p>
          )}
        </FormField>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <FormField label="שנה" error={errors.year} required>
            <input
              type="number"
              min={2020}
              max={2100}
              disabled={isPeriodDisabled}
              className={`${formInputClass} w-full disabled:cursor-not-allowed disabled:opacity-60`}
              {...register('year', {
                required: 'שדה חובה',
                valueAsNumber: true,
                min: { value: 2020, message: 'שנה לא תקינה' },
                max: { value: 2100, message: 'שנה לא תקינה' },
              })}
            />
          </FormField>
          <FormField label="חודש (1–12)" error={errors.month} required>
            <input
              type="number"
              min={1}
              max={12}
              disabled={isPeriodDisabled}
              className={`${formInputClass} w-full disabled:cursor-not-allowed disabled:opacity-60`}
              {...register('month', {
                required: 'שדה חובה',
                valueAsNumber: true,
                min: { value: 1, message: '1–12' },
                max: { value: 12, message: '1–12' },
              })}
            />
          </FormField>
        </div>
      )}

      {!isWeekly && isPeriodDisabled && (
        <p className="text-xs text-(--color-text-muted)">{editEffectiveFromLockedHint()}</p>
      )}

      {isWeekly ? (
        <FormField label={reminderDayFormLabel(frequency)} error={errors.reminder_day} required>
          <div className="flex flex-wrap gap-1.5">
            {WEEKDAY_INDEXES.map((day) => {
              const active = Number(dayWatch) === day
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
                  className={`flex-1 min-w-[58px] rounded-lg border py-2 text-sm font-medium transition ${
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
              required: 'שדה חובה',
              valueAsNumber: true,
              min: { value: 0, message: '0–6' },
              max: { value: 6, message: '0–6' },
            })}
          />
        </FormField>
      ) : (
        <FormField
          label={`${reminderDayFormLabel(frequency)} (תחילת חלון)`}
          error={errors.reminder_day}
          required
        >
          <input
            type="number"
            min={1}
            max={31}
            className={`${formInputClass} w-full`}
            {...register('reminder_day', {
              required: 'שדה חובה',
              valueAsNumber: true,
              min: { value: 1, message: '1–31' },
              max: { value: 31, message: '1–31' },
            })}
          />
          {dayWatch >= 29 && (
            <p className="text-xs text-(--color-text-muted)">{shortMonthReminderDayHint()}</p>
          )}
        </FormField>
      )}

      <FormField label={periodTargetFormLabel()} error={errors.period_target} required>
        <div className="flex gap-2">
          {periodOptions.map((opt) => {
            const active = periodTargetWatch === opt.value
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() =>
                  setValue('period_target', opt.value, {
                    shouldDirty: true,
                    shouldValidate: true,
                  })
                }
                className={`flex-1 rounded-lg border py-2 text-sm font-medium transition ${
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
        <p className="mt-1.5 text-xs text-(--color-text-muted)">
          {periodTargetFormHint(frequency)}
        </p>
        <input
          type="hidden"
          {...register('period_target', { required: 'שדה חובה' })}
        />
      </FormField>

      <FormField label="הערה (אופציונלי)" error={errors.note}>
        <input
          type="text"
          maxLength={250}
          placeholder="לדוגמה: ערך התחלתי"
          className={`${formInputClass} w-full`}
          {...register('note', { maxLength: { value: 250, message: 'עד 250 תווים' } })}
        />
      </FormField>

      {generalError && <ErrorPanel variant="compact" message={generalError} />}

      <div className="flex justify-end gap-2 border-t border-(--color-border) pt-3">
        <button
          type="button"
          onClick={onCancel}
          disabled={mutation.isPending}
          className="rounded-lg border border-(--color-border) px-4 py-2 text-sm text-(--color-text-secondary) transition hover:bg-(--color-primary-soft) disabled:opacity-50"
        >
          ביטול
        </button>
        <button
          type="submit"
          disabled={mutation.isPending}
          className="rounded-lg bg-(--color-primary) px-4 py-2 text-sm font-medium text-white transition hover:bg-(--color-primary-hover) disabled:opacity-60"
        >
          {mutation.isPending ? 'שומר...' : 'שמור'}
        </button>
      </div>
    </form>
  )
}
