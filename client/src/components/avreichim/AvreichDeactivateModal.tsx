import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { Modal } from '../ui/Modal'
import { FormField } from '../ui/FormField'
import { formInputClass } from '../ui/formStyles'
import { addDaysISO, formatDateHe, todayISO } from '../../utils/time'
import { formatFullName } from '../../utils/name'
import type { Avreich } from '../../types/avreich.type'
import type { ApiError } from '../../api/apiError'

type DeactivateFormValues = {
  deactivatedAt: string
}

type AvreichDeactivateModalProps = {
  isOpen: boolean
  onClose: () => void
  onConfirm: (deactivatedAt: string) => Promise<void> | void
  isSubmitting?: boolean
  error?: ApiError | null
  avreich: Avreich
}

type ConflictDetails = {
  sessions?: number
  ones?: number
  bonuses?: {
    daily?: number
    weekly?: number
    monthly?: number
    one_time?: number
  }
}

function renderConflict(error: ApiError) {
  if (error.code !== 'DEACTIVATION_DATE_CONFLICT') {
    return error.message
  }
  const details = (error.details ?? {}) as ConflictDetails
  const b = details.bonuses
  const bonusTotal =
    (b?.daily ?? 0) + (b?.weekly ?? 0) + (b?.monthly ?? 0) + (b?.one_time ?? 0)
  const lines: string[] = []
  if (details.sessions) lines.push(`${details.sessions} דיווחי נוכחות`)
  if (details.ones) lines.push(`${details.ones} דיווחי אונס`)
  if (bonusTotal) lines.push(`${bonusTotal} דיווחי בונוס`)

  return (
    <>
      <p className="font-medium">לא ניתן להשבית בתאריך זה — קיימים דיווחים מאוחרים יותר:</p>
      {lines.length > 0 && (
        <ul className="mt-1 list-inside list-disc">
          {lines.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      )}
      <p className="mt-1">בחר תאריך השבתה מאוחר יותר, או מחק קודם את הדיווחים.</p>
    </>
  )
}

export function AvreichDeactivateModal({
  isOpen,
  onClose,
  onConfirm,
  isSubmitting = false,
  error = null,
  avreich,
}: AvreichDeactivateModalProps) {
  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<DeactivateFormValues>({
    defaultValues: { deactivatedAt: todayISO() },
  })

  useEffect(() => {
    if (!isOpen) return
    reset({ deactivatedAt: todayISO() })
  }, [isOpen, reset])

  const selectedDate = watch('deactivatedAt')
  const inactiveFrom = selectedDate ? formatDateHe(addDaysISO(selectedDate, 1)) : null

  const handleFormSubmit = async (values: DeactivateFormValues) => {
    await onConfirm(values.deactivatedAt)
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="השבתת אברך">
      <form className="flex flex-col gap-4" onSubmit={handleSubmit(handleFormSubmit)}>
        <p className="text-sm text-(--color-text-primary)">
          האברך{' '}
          <span className="font-semibold">{formatFullName(avreich)}</span>{' '}
          יישאר פעיל עד התאריך שנבחר <span className="font-semibold">(כולל)</span>, ויהפוך
          ללא-פעיל החל מ-{inactiveFrom ?? '—'} (היום שאחרי). השיוכים הפעילים שלו לסדרים ייסגרו
          באותו תאריך.
          <br />
          <span className="font-semibold">כל ההיסטוריה תישמר</span> (נוכחות, בונוסים, אונסים) —
          הדוחות לימים שבהם היה פעיל ימשיכו להציג אותו כרגיל.
        </p>

        <FormField label="תאריך השבתה (יום פעילות אחרון)" error={errors.deactivatedAt} required>
          <input
            type="date"
            className={formInputClass}
            disabled={isSubmitting}
            min={avreich.effective_period_valid_from ?? undefined}
            {...register('deactivatedAt', { required: 'תאריך השבתה הוא שדה חובה' })}
          />
        </FormField>

        {error && (
          <div className="rounded-md bg-(--color-danger-bg) px-2.5 py-2 text-sm text-(--color-danger-text)">
            {renderConflict(error)}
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
            {isSubmitting ? 'משבית...' : 'השבת אברך'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
