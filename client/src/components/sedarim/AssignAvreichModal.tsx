import { useEffect, useMemo } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Modal } from '../ui/Modal'
import { FormField } from '../ui/FormField'
import { formInputClass } from '../ui/formStyles'
import { SearchableSelect } from '../ui/SearchableSelect'
import { todayISO } from '../../utils/time'
import { formatFullName } from '../../utils/name'
import type { SederLinkedAvreich } from '../../types/seder.type'
import type { Avreich } from '../../types/avreich.type'
import type { ApiError } from '../../api/apiError'

type AssignFormValues = {
  avreichId: number | null
  validFrom: string
}

type AssignAvreichModalProps = {
  isOpen: boolean
  onClose: () => void
  onAssign: (payload: { avreichId: number; validFrom: string }) => Promise<void> | void
  isAssigning?: boolean
  assignError?: ApiError | null
  allAvreichim: Avreich[] | undefined
  assignedAvreichim: SederLinkedAvreich[]
  isLoading?: boolean
}

export function AssignAvreichModal({
  isOpen,
  onClose,
  onAssign,
  isAssigning = false,
  assignError = null,
  allAvreichim,
  assignedAvreichim,
  isLoading = false,
}: AssignAvreichModalProps) {
  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AssignFormValues>({
    defaultValues: { avreichId: null, validFrom: todayISO() },
  })

  useEffect(() => {
    if (!isOpen) return
    reset({ avreichId: null, validFrom: todayISO() })
  }, [isOpen, reset])

  // ניתן לשייך רק אברך פעיל **היום** (השרת חוסם לא-פעיל/עתידי ב-assertAvreichActive),
  // ושעוד אינו משויך בשיוך שלא-הסתיים. `allAvreichim` עשוי לכלול עתידיים (is_active=0).
  const available = useMemo(() => {
    const assignedIds = new Set(assignedAvreichim.map((a) => a.id))
    return (allAvreichim ?? []).filter((a) => a.is_active === 1 && !assignedIds.has(a.id))
  }, [allAvreichim, assignedAvreichim])

  const handleFormSubmit = async (values: AssignFormValues) => {
    if (values.avreichId == null) return
    await onAssign({ avreichId: values.avreichId, validFrom: values.validFrom })
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="שיוך אברך לסדר">
      <form className="flex flex-col gap-4" onSubmit={handleSubmit(handleFormSubmit)}>
        <FormField label="בחירת אברך" error={errors.avreichId} required>
          <Controller
            control={control}
            name="avreichId"
            rules={{ required: 'יש לבחור אברך' }}
            render={({ field }) => (
              <SearchableSelect
                items={available}
                value={available.find((a) => a.id === field.value) ?? null}
                onChange={(item) => field.onChange(item?.id ?? null)}
                getItemId={(a) => a.id}
                getItemLabel={(a) => formatFullName(a)}
                renderItem={(a) => (
                  <>
                    <span className="font-medium">{formatFullName(a)}</span>
                    <span className="text-(--color-text-muted)">{a.personal_code}</span>
                  </>
                )}
                filterFn={(a, q) =>
                  formatFullName(a).toLowerCase().includes(q) ||
                  a.personal_code.toLowerCase().includes(q)
                }
                placeholder="חיפוש לפי שם או קוד אישי..."
                emptyMessage="כל האברכים כבר משויכים לסדר זה."
                isLoading={isLoading}
                disabled={isAssigning}
                inline
              />
            )}
          />
        </FormField>

        <FormField label="משויך החל מ-" error={errors.validFrom} required>
          <input
            type="date"
            className={formInputClass}
            disabled={isAssigning}
            {...register('validFrom', { required: 'תאריך התחלה הוא שדה חובה' })}
          />
        </FormField>

        {assignError && (
          <div className="rounded-md bg-(--color-danger-bg) px-2.5 py-2 text-sm text-(--color-danger-text)">
            {assignError.message}
          </div>
        )}

        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={isAssigning}
            className="inline-flex items-center justify-center rounded-lg border border-(--color-border) bg-(--color-bg-surface) px-4 py-2 text-sm font-medium text-(--color-text-secondary) transition hover:bg-(--color-primary-soft)"
          >
            ביטול
          </button>
          <button
            type="submit"
            disabled={isAssigning}
            className="inline-flex items-center justify-center rounded-lg bg-(--color-primary) px-4 py-2 text-sm font-medium text-white transition hover:bg-(--color-primary-hover) disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isAssigning ? 'משייך...' : 'שיוך'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
