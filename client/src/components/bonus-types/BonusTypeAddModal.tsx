import { useEffect, useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { Modal } from '../ui/Modal'
import { ErrorPanel } from '../ui/ErrorPanel'
import { BonusTypeBasicFields } from './BonusTypeBasicFields'
import { BonusTypeOptionsEditor } from './BonusTypeOptionsEditor'
import { BonusTypeSedarimField } from './BonusTypeSedarimField'
import { BonusTypeReminderSection } from './BonusTypeReminderSection'
import { useCreateBonusTypeMutation } from '../../react-query/bonusTypes'
import type {
  BonusTypeFormValues,
  CreateBonusTypePayload,
} from '../../types/bonusType.type'
import { ApiError } from '../../api/apiError'

type ExistingBonus = { id: number; name: string }

type BonusTypeAddModalProps = {
  isOpen: boolean
  onClose: () => void
  /** רשימת בונוסים קיימים — לבחירת position יחסי */
  existingBonuses: ExistingBonus[]
}

function buildDefaults(): BonusTypeFormValues {
  return {
    name: '',
    description: '',
    frequency: 'daily',
    scope: 'per_avreich',
    value_type: 'boolean',
    position: { type: 'end' },
    is_active: true,
    options: [],
    sedarim_ids: [],
    reminder_enabled: true,
    reminder_day: 25,
    reminder_period_target: 'current',
  }
}

function formValuesToCreatePayload(values: BonusTypeFormValues): CreateBonusTypePayload {
  const base: CreateBonusTypePayload = {
    name: values.name.trim(),
    description: values.description.trim() || null,
    frequency: values.frequency,
    scope: values.scope,
    value_type: values.value_type,
    position: values.position,
    is_active: values.is_active,
    sedarim_ids: values.sedarim_ids,
    options:
      values.value_type === 'select'
        ? values.options.map((o) => ({
            value: o.value.trim(),
            label: o.label.trim(),
            display_order: o.display_order,
            is_active: o.is_active,
          }))
        : undefined,
  }

  // שדות reminder נשלחים ל-weekly ול-monthly. השרת ייצור stream + schedule
  // בטרנזקציה אטומית; ל-daily/one_time השדות מתעלמים בשרת.
  if (values.frequency === 'weekly' || values.frequency === 'monthly') {
    base.reminder_enabled = values.reminder_enabled
    base.reminder_day = values.reminder_day
    base.reminder_period_target = values.reminder_period_target
  }

  return base
}

/** Defaults של `reminder_day` לפי תדירות: weekly=4 (חמישי), monthly=25. */
function reminderDayDefaultFor(frequency: BonusTypeFormValues['frequency']): number {
  return frequency === 'weekly' ? 4 : 25
}

export function BonusTypeAddModal({
  isOpen,
  onClose,
  existingBonuses,
}: BonusTypeAddModalProps) {
  const createMutation = useCreateBonusTypeMutation()

  const defaults = useMemo(() => buildDefaults(), [])

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    reset,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<BonusTypeFormValues>({
    defaultValues: defaults,
  })

  useEffect(() => {
    if (isOpen) {
      reset(defaults)
      createMutation.reset()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen])

  const valueType = watch('value_type')
  const frequency = watch('frequency')

  // איפוס `reminder_day` ל-default המתאים בכל שינוי `frequency`. מונע מצב שבו
  // המשתמש בחר 25 ל-monthly, החליף ל-weekly, ונשלח 25 (לא תקני בקונבנציית
  // יום-בשבוע 0-6). פועל רק כש-frequency משתנה ל-weekly/monthly (אחרת השדה
  // לא נשלח לשרת ממילא).
  useEffect(() => {
    if (frequency !== 'weekly' && frequency !== 'monthly') return
    setValue('reminder_day', reminderDayDefaultFor(frequency), {
      shouldDirty: false,
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [frequency])

  const onSubmit = async (values: BonusTypeFormValues) => {
    if (values.value_type === 'select' && values.options.length === 0) {
      setError('options', { message: 'חייב לכלול לפחות אופציה אחת' })
      return
    }
    try {
      await createMutation.mutateAsync(formValuesToCreatePayload(values))
      onClose()
    } catch (err) {
      if (err instanceof ApiError && err.fields) {
        Object.entries(err.fields).forEach(([field, message]) => {
          setError(field as keyof BonusTypeFormValues, { message: String(message) })
        })
      }
    }
  }

  const submitForm = handleSubmit(onSubmit)
  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    clearErrors()
    return submitForm(e)
  }

  const submissionError = createMutation.error as ApiError | null
  const generalError =
    submissionError && !submissionError.fields ? submissionError.message : null

  const optionsSlot =
    valueType === 'select' ? (
      <div className="flex flex-col gap-2 rounded-lg border border-(--color-border) bg-(--color-bg-app) p-3">
        <h5 className="text-xs font-semibold text-(--color-text-primary)">אופציות</h5>
        <BonusTypeOptionsEditor control={control} register={register} errors={errors} />
      </div>
    ) : null

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="הוספת סוג בונוס חדש">
      <form className="flex flex-col gap-5" onSubmit={handleFormSubmit}>
        {generalError && <ErrorPanel message={generalError} variant="compact" />}

        <section className="flex flex-col gap-3">
          <h4 className="text-sm font-semibold text-(--color-text-primary)">פרטים בסיסיים</h4>
          <BonusTypeBasicFields
            register={register}
            control={control}
            errors={errors}
            existingBonuses={existingBonuses}
            slotBeforeDescription={optionsSlot}
          />
        </section>

        <section className="flex flex-col gap-3">
          <h4 className="text-sm font-semibold text-(--color-text-primary)">שיוך לסדרים</h4>
          <BonusTypeSedarimField control={control} />
        </section>

        {(frequency === 'weekly' || frequency === 'monthly') && (
          <section className="flex flex-col gap-3">
            <h4 className="text-sm font-semibold text-(--color-text-primary)">תזכורות</h4>
            <BonusTypeReminderSection
              register={register}
              watch={watch}
              setValue={setValue}
              errors={errors}
              frequency={frequency}
            />
          </section>
        )}

        <div className="flex items-center justify-end gap-2 border-t border-(--color-border) pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={createMutation.isPending}
            className="inline-flex items-center justify-center rounded-lg border border-(--color-border) bg-(--color-bg-surface) px-4 py-2 text-sm font-medium text-(--color-text-secondary) transition hover:bg-(--color-primary-soft) disabled:opacity-50"
          >
            ביטול
          </button>
          <button
            type="submit"
            disabled={createMutation.isPending}
            className="inline-flex items-center justify-center rounded-lg bg-(--color-primary) px-4 py-2 text-sm font-medium text-white transition hover:bg-(--color-primary-hover) disabled:cursor-not-allowed disabled:opacity-60"
          >
            {createMutation.isPending ? 'יוצר...' : 'צור'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
