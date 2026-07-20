import { useEffect, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { FormField } from '../ui/FormField'
import { FormError } from '../ui/FormError'
import { FormFooter } from '../ui/FormFooter'
import { InlineConfirmDelete } from '../ui/InlineConfirmDelete'
import { formInputClass } from '../ui/formStyles'
import { NoteField } from '../attendance/detail-modal/NoteField'
import { PeriodTypeToggle } from './PeriodTypeToggle'
import { useFormServerErrors } from '../../hooks/useFormServerErrors'
import type { ApiError } from '../../api/apiError'
import type {
  PeriodFormValues,
  PeriodOverlapDetails,
} from '../../types/calendar.type'

type PeriodFormProps = {
  defaultValues: PeriodFormValues
  onSubmit: (values: PeriodFormValues) => void
  onCancel: () => void
  onDelete?: () => void
  submitLabel: string
  isSubmitting: boolean
  isDeleting?: boolean
  error: ApiError | null
  deleteError?: ApiError | null
}

export function PeriodForm({
  defaultValues,
  onSubmit,
  onCancel,
  onDelete,
  submitLabel,
  isSubmitting,
  isDeleting = false,
  error,
  deleteError = null,
}: PeriodFormProps) {
  const [confirmDelete, setConfirmDelete] = useState(false)

  const {
    register,
    control,
    handleSubmit,
    setError,
    reset,
    watch,
    formState: { errors },
  } = useForm<PeriodFormValues>({ mode: 'onChange', defaultValues })

  useEffect(() => {
    reset(defaultValues)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    defaultValues.name,
    defaultValues.period_type,
    defaultValues.start_date,
    defaultValues.end_date,
    defaultValues.note,
    reset,
  ])

  useFormServerErrors(error, setError, [
    'name',
    'period_type',
    'start_date',
    'end_date',
  ])

  const startDate = watch('start_date')
  const overlap =
    error?.code === 'PERIOD_OVERLAP'
      ? (error.details as PeriodOverlapDetails)
      : null

  return (
    <form className="flex flex-col gap-3" onSubmit={handleSubmit(onSubmit)} dir="rtl">
      <FormField label="שם" error={errors.name} required>
        <input
          type="text"
          className={formInputClass}
          {...register('name', { required: 'שם התקופה הוא שדה חובה' })}
        />
      </FormField>

      <FormField label="סוג" error={errors.period_type} required>
        <Controller
          control={control}
          name="period_type"
          rules={{ required: 'סוג התקופה הוא שדה חובה' }}
          render={({ field }) => (
            <PeriodTypeToggle value={field.value} onChange={field.onChange} />
          )}
        />
      </FormField>

      <div className="grid grid-cols-2 gap-2">
        <FormField label="מתאריך" error={errors.start_date} required>
          <input
            type="date"
            className={formInputClass}
            {...register('start_date', { required: 'תאריך התחלה הוא שדה חובה' })}
          />
        </FormField>
        <FormField label="עד תאריך" error={errors.end_date} required>
          <input
            type="date"
            className={formInputClass}
            {...register('end_date', {
              required: 'תאריך סיום הוא שדה חובה',
              validate: (v) =>
                !startDate || !v || v >= startDate
                  ? true
                  : 'תאריך הסיום חייב להיות אחרי תאריך ההתחלה או שווה לו',
            })}
          />
        </FormField>
      </div>

      <NoteField
        label="הערה"
        error={errors.note}
        placeholder="הערה אופציונלית"
        registration={register('note')}
      />

      {overlap ? (
        <div className="rounded-md bg-(--color-danger-bg) px-2.5 py-2 text-xs text-(--color-danger-text)">
          חופף לתקופה "{overlap.name}" ({overlap.start_date} - {overlap.end_date})
        </div>
      ) : null}
      <FormError error={overlap ? null : error} />

      <div className="flex items-center justify-between gap-2">
        {onDelete ? (
          confirmDelete ? (
            <div className="flex flex-col gap-1">
              <InlineConfirmDelete
                question="למחוק את התקופה?"
                isPending={isDeleting}
                onConfirm={onDelete}
                onCancel={() => setConfirmDelete(false)}
              />
              {deleteError ? (
                <span className="text-xs text-(--color-danger-text)">
                  {deleteError.message}
                </span>
              ) : null}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              disabled={isSubmitting || isDeleting}
              className="text-xs font-medium text-(--color-danger-text) transition hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-60"
            >
              מחק
            </button>
          )
        ) : null}
        <FormFooter
          size="sm"
          onCancel={onCancel}
          isSubmitting={isSubmitting}
          submitLabel={submitLabel}
          disabled={isDeleting}
        />
      </div>
    </form>
  )
}
