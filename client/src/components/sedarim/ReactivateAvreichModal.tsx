import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { Modal } from '../ui/Modal'
import { FormField } from '../ui/FormField'
import { formInputClass } from '../ui/formStyles'
import { todayISO, formatDateHe } from '../../utils/time'
import { formatFullName } from '../../utils/name'
import type { SederLinkedAvreich } from '../../types/seder.type'
import type { ApiError } from '../../api/apiError'

type ReactivateFormValues = {
  validFrom: string
}

type ReactivateAvreichModalProps = {
  isOpen: boolean
  onClose: () => void
  onConfirm: (validFrom: string) => Promise<void> | void
  isSubmitting?: boolean
  error?: ApiError | null
  avreich: SederLinkedAvreich
  sederName: string
}

export function ReactivateAvreichModal({
  isOpen,
  onClose,
  onConfirm,
  isSubmitting = false,
  error = null,
  avreich,
  sederName,
}: ReactivateAvreichModalProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ReactivateFormValues>({
    defaultValues: { validFrom: todayISO() },
  })

  useEffect(() => {
    if (!isOpen) return
    reset({ validFrom: todayISO() })
  }, [isOpen, reset])

  const handleFormSubmit = async (values: ReactivateFormValues) => {
    await onConfirm(values.validFrom)
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="החזרת אברך לסדר">
      <form className="flex flex-col gap-4" onSubmit={handleSubmit(handleFormSubmit)}>
        <p className="text-sm text-(--color-text-primary)">
          החזרת{' '}
          <span className="font-semibold">{formatFullName(avreich)}</span>{' '}
          לסדר <span className="font-semibold">{sederName}</span>.
          {avreich.valid_to && (
            <>
              <br />
              השיוך הקודם הסתיים בתאריך{' '}
              <span className="font-semibold">{formatDateHe(avreich.valid_to)}</span>.
            </>
          )}
          <br />
          תיווצר תקופת שיוך חדשה.
        </p>

        <FormField label="משויך החל מ-" error={errors.validFrom} required>
          <input
            type="date"
            className={formInputClass}
            disabled={isSubmitting}
            {...register('validFrom', { required: 'תאריך התחלה הוא שדה חובה' })}
          />
        </FormField>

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
            {isSubmitting ? 'מחזיר...' : 'החזר לסדר'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
