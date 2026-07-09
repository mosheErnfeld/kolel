import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { Modal } from '../ui/Modal'
import { FormField } from '../ui/FormField'
import { formInputClass } from '../ui/formStyles'
import { formatDateHe, todayISO } from '../../utils/time'
import { formatFullName } from '../../utils/name'
import type { Avreich } from '../../types/avreich.type'
import type { ApiError } from '../../api/apiError'

type ReactivateFormValues = {
  validFrom: string
}

type AvreichReactivateModalProps = {
  isOpen: boolean
  onClose: () => void
  onConfirm: (validFrom: string) => Promise<void> | void
  isSubmitting?: boolean
  error?: ApiError | null
  avreich: Avreich
}

function renderError(error: ApiError) {
  if (error.code === 'REACTIVATE_DATE_OVERLAP') {
    const earliest = (error.details as { earliest_allowed?: string | null } | undefined)
      ?.earliest_allowed
    return earliest
      ? `התאריך חופף לתקופת פעילות קודמת. ניתן להפעיל מ-${formatDateHe(earliest)} ואילך.`
      : error.message
  }
  return error.message
}

export function AvreichReactivateModal({
  isOpen,
  onClose,
  onConfirm,
  isSubmitting = false,
  error = null,
  avreich,
}: AvreichReactivateModalProps) {
  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<ReactivateFormValues>({
    defaultValues: { validFrom: todayISO() },
  })

  useEffect(() => {
    if (!isOpen) return
    reset({ validFrom: todayISO() })
  }, [isOpen, reset])

  const selectedDate = watch('validFrom')
  const isFuture = selectedDate > todayISO()

  const handleFormSubmit = async (values: ReactivateFormValues) => {
    await onConfirm(values.validFrom)
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="הפעלת אברך מחדש">
      <form className="flex flex-col gap-4" onSubmit={handleSubmit(handleFormSubmit)}>
        <p className="text-sm text-(--color-text-primary)">
          להפעיל מחדש את{' '}
          <span className="font-semibold">{formatFullName(avreich)}</span>
          ? האברך יהפוך לפעיל החל מ-{selectedDate ? formatDateHe(selectedDate) : '—'}.
          {isFuture && ' עד אז הוא יוצג כ"פעיל מ-" (טרם פעיל).'}
          <br />
          שיוכים לסדרים יש לעדכן ידנית בדף הסדר.
        </p>

        <FormField label="פעיל מתאריך" error={errors.validFrom} required>
          <input
            type="date"
            className={formInputClass}
            disabled={isSubmitting}
            min={todayISO()}
            {...register('validFrom', { required: 'תאריך הפעלה הוא שדה חובה' })}
          />
        </FormField>

        {error && (
          <div className="rounded-md bg-(--color-danger-bg) px-2.5 py-2 text-sm text-(--color-danger-text)">
            {renderError(error)}
          </div>
        )}

        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="inline-flex items-center justify-center rounded-lg border border-(--color-border) bg-(--color-bg-surface) px-4 py-2 text-sm font-medium text-(--color-text-secondary) transition hover:bg-(--color-primary-soft)"
          >
            ביטול
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center justify-center rounded-lg bg-(--color-primary) px-4 py-2 text-sm font-medium text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? 'מבצע...' : 'הפעל מחדש'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
