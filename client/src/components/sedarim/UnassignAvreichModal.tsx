import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { Modal } from '../ui/Modal'
import { FormField } from '../ui/FormField'
import { formInputClass } from '../ui/formStyles'
import { todayISO, formatDateHe } from '../../utils/time'
import { formatFullName } from '../../utils/name'
import type { SederLinkedAvreich } from '../../types/seder.type'
import type { ApiError } from '../../api/apiError'

type UnassignFormValues = {
  validTo: string
}

type UnassignAvreichModalProps = {
  isOpen: boolean
  onClose: () => void
  onConfirm: (validTo: string) => Promise<void> | void
  isSubmitting?: boolean
  error?: ApiError | null
  avreich: SederLinkedAvreich
  sederName: string
}

export function UnassignAvreichModal({
  isOpen,
  onClose,
  onConfirm,
  isSubmitting = false,
  error = null,
  avreich,
  sederName,
}: UnassignAvreichModalProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<UnassignFormValues>({
    defaultValues: { validTo: todayISO() },
  })

  useEffect(() => {
    if (!isOpen) return
    reset({ validTo: todayISO() })
  }, [isOpen, reset])

  const handleFormSubmit = async (values: UnassignFormValues) => {
    await onConfirm(values.validTo)
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="הסרת אברך מהסדר">
      <form className="flex flex-col gap-4" onSubmit={handleSubmit(handleFormSubmit)}>
        <p className="text-sm text-(--color-text-primary)">
          הסרת{' '}
          <span className="font-semibold">{formatFullName(avreich)}</span>{' '}
          מסדר <span className="font-semibold">{sederName}</span>.
          <br />
          משויך מתאריך <span className="font-semibold">{formatDateHe(avreich.valid_from)}</span>.
          <br />
          הנוכחות ההיסטורית תישמר ותמשיך להופיע בדוחות.
        </p>

        <FormField label="הסרה בתוקף מ-" error={errors.validTo} required>
          <input
            type="date"
            className={formInputClass}
            disabled={isSubmitting}
            min={avreich.valid_from}
            {...register('validTo', { required: 'תאריך הסרה הוא שדה חובה' })}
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
            className="inline-flex items-center justify-center rounded-lg bg-red-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? 'מסיר...' : 'הסר מהסדר'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
