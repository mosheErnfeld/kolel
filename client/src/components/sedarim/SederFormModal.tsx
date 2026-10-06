import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Modal } from '../ui/Modal'
import { FormField } from '../ui/FormField'
import { TimeField } from '../ui/TimeField'
import { formInputClass } from '../ui/formStyles'
import type { CreateSederPayload, SederSummary } from '../../types/seder.type'
import type { PatternDays } from '../../types/calendar.type'
import type { ApiError } from '../../api/apiError'
import { FALLBACK_PATTERN_DAYS } from '../../utils/calendarHelpers'
import { ACTIVITY_DAYS_COPY } from '../../constants/activityDaysCopy'
import { SederActivityDaysStrip } from './activity-days/SederActivityDaysStrip'
import { formatHMS } from '../../utils/time'

type SederFormValues = {
  name: string
  start_time: string
  end_time: string
  description: string
  is_active: boolean
  days: PatternDays
}

type SederFormModalProps = {
  title?: string
  isOpen: boolean
  onClose: () => void
  onSubmit: (seder: CreateSederPayload, days?: PatternDays) => Promise<void> | void
  isSubmitting?: boolean
  error?: ApiError | null
  defaultValues?: SederSummary
}

export function SederFormModal({
  title = 'הוספת סדר',
  isOpen,
  onClose,
  onSubmit,
  isSubmitting = false,
  error = null,
  defaultValues,
}: SederFormModalProps) {
  const isEdit = Boolean(defaultValues)
  const {
    register,
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm<SederFormValues>({
    defaultValues: {
      name: defaultValues?.name ?? '',
      start_time: defaultValues?.start_time ? formatHMS(defaultValues.start_time) : '',
      end_time: defaultValues?.end_time ? formatHMS(defaultValues.end_time) : '',
      description: defaultValues?.description ?? '',
      is_active: defaultValues ? Boolean(defaultValues.is_active) : true,
      days: { ...FALLBACK_PATTERN_DAYS },
    },
  })

  useEffect(() => {
    if (!isOpen) return
    reset({
      name: defaultValues?.name ?? '',
      start_time: defaultValues?.start_time ? formatHMS(defaultValues.start_time) : '',
      end_time: defaultValues?.end_time ? formatHMS(defaultValues.end_time) : '',
      description: defaultValues?.description ?? '',
      is_active: defaultValues ? Boolean(defaultValues.is_active) : true,
      days: { ...FALLBACK_PATTERN_DAYS },
    })
  }, [isOpen, defaultValues, reset])

  useEffect(() => {
    if (!error?.fields) return
    Object.entries(error.fields).forEach(([field, message]) => {
      setError(field as keyof SederFormValues, { message })
    })
  }, [error, setError])

  const handleFormSubmit = (values: SederFormValues) => {
    const seder: CreateSederPayload = {
      name: values.name,
      start_time: values.start_time,
      end_time: values.end_time,
      description: values.description || undefined,
      is_active: values.is_active ? 1 : 0,
    }
    return onSubmit(seder, isEdit ? undefined : values.days)
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title}>
      <form className="flex flex-col gap-4" onSubmit={handleSubmit(handleFormSubmit)}>
        <FormField label="שם הסדר" error={errors.name} required>
          <input
            className={formInputClass}
            placeholder="לדוגמה: שחרית"
            {...register('name', { required: 'שם הסדר הוא שדה חובה' })}
          />
        </FormField>

        <div className="grid grid-cols-2 gap-4">
          <FormField label="שעת התחלה" error={errors.start_time} required>
            <Controller
              control={control}
              name="start_time"
              rules={{ required: 'שעת התחלה היא שדה חובה' }}
              render={({ field }) => (
                <TimeField
                  aria-label="שעת התחלה"
                  value={field.value}
                  onChange={field.onChange}
                />
              )}
            />
          </FormField>

          <FormField label="שעת סיום" error={errors.end_time} required>
            <Controller
              control={control}
              name="end_time"
              rules={{ required: 'שעת סיום היא שדה חובה' }}
              render={({ field }) => (
                <TimeField
                  aria-label="שעת סיום"
                  value={field.value}
                  onChange={field.onChange}
                />
              )}
            />
          </FormField>
        </div>

        {!isEdit && (
          <FormField label={ACTIVITY_DAYS_COPY.form.label}>
            <Controller
              control={control}
              name="days"
              render={({ field }) => (
                <SederActivityDaysStrip
                  value={field.value}
                  onChange={field.onChange}
                  disabled={isSubmitting}
                />
              )}
            />
          </FormField>
        )}

        <FormField label="תיאור" error={errors.description}>
          <textarea
            className={`min-h-20 ${formInputClass}`}
            placeholder="תיאור קצר של הסדר (אופציונלי)"
            {...register('description')}
          />
        </FormField>

        <FormField label="" error={undefined}>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-(--color-text-primary)">
            <input type="checkbox" className="h-4 w-4 accent-(--color-primary)" {...register('is_active')} />
            סדר פעיל
          </label>
        </FormField>

        {error && !error.fields && (
          <div className="rounded-md bg-(--color-danger-bg) px-2.5 py-2 text-sm text-(--color-danger-text)">
            {error.message}
          </div>
        )}

        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center rounded-lg border border-(--color-border) bg-(--color-bg-surface) px-4 py-2 text-sm font-medium text-(--color-text-secondary) transition hover:bg-(--color-primary-soft)"
            disabled={isSubmitting}
          >
            ביטול
          </button>
          <button
            type="submit"
            className="inline-flex items-center justify-center rounded-lg bg-(--color-primary) px-4 py-2 text-sm font-medium text-white transition hover:bg-(--color-primary-hover) disabled:cursor-not-allowed disabled:opacity-60"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'שומר...' : 'שמור'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
