import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { Modal } from '../ui/Modal'
import { FormField } from '../ui/FormField'
import { formInputClass } from '../ui/formStyles'
import { formatFullName } from '../../utils/name'
import type { SederLinkedAvreich, UpdateAssignmentPayload } from '../../types/seder.type'
import type { ApiError } from '../../api/apiError'

type EditAssignmentFormValues = {
  validFrom: string
  validTo: string
}

type EditAssignmentModalProps = {
  isOpen: boolean
  onClose: () => void
  onConfirm: (payload: UpdateAssignmentPayload) => Promise<void> | void
  isSubmitting?: boolean
  error?: ApiError | null
  avreich: SederLinkedAvreich
  sederName: string
}

export function EditAssignmentModal({
  isOpen,
  onClose,
  onConfirm,
  isSubmitting = false,
  error = null,
  avreich,
  sederName,
}: EditAssignmentModalProps) {
  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm<EditAssignmentFormValues>({
    defaultValues: {
      validFrom: avreich.valid_from,
      validTo: avreich.valid_to ?? '',
    },
  })

  useEffect(() => {
    if (!isOpen) return
    reset({
      validFrom: avreich.valid_from,
      validTo: avreich.valid_to ?? '',
    })
  }, [isOpen, avreich, reset])

  const validFrom = watch('validFrom')

  const handleFormSubmit = async (values: EditAssignmentFormValues) => {
    await onConfirm({
      valid_from: values.validFrom,
      valid_to: values.validTo === '' ? null : values.validTo,
    })
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="עריכת תאריכי שיוך">
      <form className="flex flex-col gap-4" onSubmit={handleSubmit(handleFormSubmit)}>
        <p className="text-sm text-(--color-text-primary)">
          עריכת השיוך של{' '}
          <span className="font-semibold">{formatFullName(avreich)}</span>{' '}
          לסדר <span className="font-semibold">{sederName}</span>.
        </p>

        <div className="grid grid-cols-2 gap-4">
          <FormField label="משויך מ-" error={errors.validFrom} required>
            <input
              type="date"
              className={formInputClass}
              disabled={isSubmitting}
              {...register('validFrom', { required: 'תאריך התחלה הוא שדה חובה' })}
            />
          </FormField>

          <FormField label="משויך עד" error={errors.validTo}>
            <input
              type="date"
              className={formInputClass}
              disabled={isSubmitting}
              min={validFrom || undefined}
              {...register('validTo', {
                validate: (value) =>
                  value === '' || value >= validFrom || 'תאריך הסיום לא יכול להיות לפני תאריך ההתחלה',
              })}
            />
          </FormField>
        </div>

        <p className="text-xs text-(--color-text-muted)">
          השאר ריק אם השיוך עדיין פעיל.
        </p>

        {error && (
          <div className="rounded-md bg-(--color-danger-bg) px-2.5 py-2 text-sm text-(--color-danger-text)">
            {error.message}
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
            className="inline-flex items-center justify-center rounded-lg bg-(--color-primary) px-4 py-2 text-sm font-medium text-white transition hover:bg-(--color-primary-hover) disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? 'שומר...' : 'שמור'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
