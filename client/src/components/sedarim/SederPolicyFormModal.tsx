import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { Modal } from '../ui/Modal'
import { FormField } from '../ui/FormField'
import type { UpsertSederPolicyPayload, SederPolicy } from '../../types/seder.type'
import type { ApiError } from '../../api/apiError'

type PolicyFormValues = {
  phone_window_before_minutes: number
  phone_window_after_minutes: number
  is_active: boolean
}

type SederPolicyFormModalProps = {
  isOpen: boolean
  onClose: () => void
  onSubmit: (payload: UpsertSederPolicyPayload) => Promise<void> | void
  isSubmitting?: boolean
  error?: ApiError | null
  defaultValues?: SederPolicy | null
}

const inputClassName =
  'rounded-lg border border-(--color-border) bg-(--color-bg-surface) px-3 py-2.5 text-sm text-(--color-text-primary) outline-none transition focus:border-(--color-primary) focus:ring-2 focus:ring-(--color-primary-soft)'

export function SederPolicyFormModal({
  isOpen,
  onClose,
  onSubmit,
  isSubmitting = false,
  error = null,
  defaultValues,
}: SederPolicyFormModalProps) {
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm<PolicyFormValues>({
    defaultValues: {
      phone_window_before_minutes: defaultValues?.phone_window_before_minutes ?? 10,
      phone_window_after_minutes: defaultValues?.phone_window_after_minutes ?? 5,
      is_active: defaultValues ? Boolean(defaultValues.is_active) : true,
    },
  })

  useEffect(() => {
    if (!isOpen) return
    reset({
      phone_window_before_minutes: defaultValues?.phone_window_before_minutes ?? 10,
      phone_window_after_minutes: defaultValues?.phone_window_after_minutes ?? 5,
      is_active: defaultValues ? Boolean(defaultValues.is_active) : true,
    })
  }, [isOpen, defaultValues, reset])

  useEffect(() => {
    if (!error?.fields) return
    Object.entries(error.fields).forEach(([field, message]) => {
      setError(field as keyof PolicyFormValues, { message })
    })
  }, [error, setError])

  const handleFormSubmit = (values: PolicyFormValues) => {
    return onSubmit({
      phone_window_before_minutes: Number(values.phone_window_before_minutes),
      phone_window_after_minutes: Number(values.phone_window_after_minutes),
      is_active: values.is_active ? 1 : 0,
    })
  }

  const title = defaultValues ? 'עריכת מדיניות טלפון' : 'הגדרת מדיניות טלפון'

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title}>
      <form className="flex flex-col gap-4" onSubmit={handleSubmit(handleFormSubmit)}>
        <FormField label="חלון טלפון לפני הסדר (דקות)" error={errors.phone_window_before_minutes} required>
          <input
            type="number"
            min={0}
            className={inputClassName}
            {...register('phone_window_before_minutes', {
              required: 'שדה חובה',
              min: { value: 0, message: 'ערך מינימלי: 0' },
            })}
          />
        </FormField>

        <FormField label="חלון טלפון אחרי הסדר (דקות)" error={errors.phone_window_after_minutes} required>
          <input
            type="number"
            min={0}
            className={inputClassName}
            {...register('phone_window_after_minutes', {
              required: 'שדה חובה',
              min: { value: 0, message: 'ערך מינימלי: 0' },
            })}
          />
        </FormField>

        <FormField label="" error={undefined}>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-(--color-text-primary)">
            <input type="checkbox" className="h-4 w-4 accent-(--color-primary)" {...register('is_active')} />
            מדיניות פעילה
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
