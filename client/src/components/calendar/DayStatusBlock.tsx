import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import type { CalendarDay, DayFormValues } from '../../types/calendar.type'
import type { ApiError } from '../../api/apiError'
import {
  PERIOD_THEME,
  PERIOD_TYPE_LABEL,
  PERIOD_UNDEFINED_THEME,
} from '../../constants/calendarStatus'
import { FormError } from '../ui/FormError'
import { InlineConfirmDelete } from '../ui/InlineConfirmDelete'
import { NoteField } from '../attendance/detail-modal/NoteField'
import { useFormServerErrors } from '../../hooks/useFormServerErrors'
import { DayTypeToggle } from './DayTypeToggle'

type DayStatusBlockProps = {
  day: CalendarDay
  onSave: (values: DayFormValues) => void
  onClear: () => void
  saveStatus: { isPending: boolean; error: ApiError | null }
  clearStatus: { isPending: boolean; error: ApiError | null }
}

export function DayStatusBlock({
  day,
  onSave,
  onClear,
  saveStatus,
  clearStatus,
}: DayStatusBlockProps) {
  const [confirmClear, setConfirmClear] = useState(false)

  const {
    control,
    handleSubmit,
    setError,
    formState: { errors, isDirty },
    register,
  } = useForm<DayFormValues>({
    mode: 'onChange',
    defaultValues: {
      day_type: day.day_type === 'no_learning' ? 'no_learning' : 'learning',
      reason: day.reason ?? '',
    },
  })

  useFormServerErrors(saveStatus.error, setError, ['day_type', 'reason'])

  if (day.day_type === 'undefined') {
    return (
      <section className="flex flex-col gap-2">
        <h3 className="text-xs font-semibold text-(--color-text-muted)">מצב היום</h3>
        <div
          className={`rounded-lg border px-3 py-3 text-sm text-(--color-text-secondary) ${PERIOD_UNDEFINED_THEME.tint}`}
        >
          יום זה אינו משויך לאף תקופה. יש להגדיר תקופה לפני עריכת מצב היום.
        </div>
      </section>
    )
  }

  const showClear = day.day_type_source === 'override'

  return (
    <form
      onSubmit={handleSubmit(onSave)}
      dir="rtl"
      className="flex flex-col gap-3"
    >
      <h3 className="text-xs font-semibold text-(--color-text-muted)">מצב היום</h3>

      {day.period && (
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${PERIOD_THEME[day.period.period_type].chip}`}
          >
            {day.period.name}
          </span>
          <span className="text-xs text-(--color-text-secondary)">
            {PERIOD_TYPE_LABEL[day.period.period_type]}
          </span>
        </div>
      )}

      <Controller
        control={control}
        name="day_type"
        render={({ field }) => (
          <DayTypeToggle value={field.value} onChange={field.onChange} />
        )}
      />

      <NoteField
        label="סיבה"
        error={errors.reason}
        placeholder="סיבה אופציונלית"
        registration={register('reason')}
      />

      <FormError error={saveStatus.error} />

      <div className="flex items-center justify-between gap-2">
        {showClear ? (
          confirmClear ? (
            <div className="flex flex-col gap-1">
              <InlineConfirmDelete
                question="לנקות את הגדרות היום ולחזור לברירת המחדל?"
                isPending={clearStatus.isPending}
                onConfirm={onClear}
                onCancel={() => setConfirmClear(false)}
              />
              {clearStatus.error ? (
                <span className="text-xs text-(--color-danger-text)">
                  {clearStatus.error.message}
                </span>
              ) : null}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              disabled={saveStatus.isPending}
              className="text-xs font-medium text-(--color-danger-text) transition hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-60"
            >
              ניקוי
            </button>
          )
        ) : (
          <span />
        )}
        <button
          type="submit"
          disabled={!isDirty || saveStatus.isPending}
          className="inline-flex items-center justify-center rounded-lg bg-(--color-primary) px-3 py-1.5 text-xs font-medium text-white transition hover:bg-(--color-primary-hover) disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saveStatus.isPending ? 'שומר...' : 'שמירה'}
        </button>
      </div>
    </form>
  )
}
