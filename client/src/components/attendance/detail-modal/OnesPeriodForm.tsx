import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { FormField } from '../../ui/FormField'
import { FormError } from '../../ui/FormError'
import { FormFooter } from '../../ui/FormFooter'
import { formInputClass } from '../../ui/formStyles'
import { TimeField } from '../../ui/TimeField'
import { formatHMS, formatHM, timeToSeconds } from '../../../utils/time'
import { deriveOnesType, type OverlapConflict } from '../../../utils/dayReportSlots'
import type { ReportOnesPayload, SederTimeRange, UpdateOnesPayload } from '../../../types/attendance.type'
import type { ApiError } from '../../../api/apiError'

const SUGGEST_TINT_CLASS = 'bg-(--color-primary-soft)'

type OnesPeriodFormValues = {
  absent_from: string
  absent_to: string
  reason: string
}

type OnesTimeField = 'absent_from' | 'absent_to'

type OnesPeriodFormProps = {
  defaultValues?: Partial<OnesPeriodFormValues>
  seder: SederTimeRange
  onSubmit: (data: Pick<ReportOnesPayload, 'ones_type' | 'absent_from' | 'absent_to' | 'reason'> | UpdateOnesPayload) => Promise<void>
  onCancel: () => void
  isSubmitting: boolean
  error: ApiError | null
  submitLabel?: string
  /** שדות שהערך בהם "מוצע" - מקבלים גוון עדין עד שעורכים אותם. */
  suggestedFields?: OnesTimeField[]
  /** שיקוף חפיפה בזמן-אמת מול נוכחות/אונס (בונה ההורה מהליבה). */
  checkConflict?: (
    absentFrom: string,
    absentTo: string,
    excludeOnesId?: number | null,
  ) => OverlapConflict | null
  /** האונס הנערך - מוחרג מבדיקת-החפיפה (null/undefined בהוספה). */
  excludeOnesId?: number | null
  /**
   * מחזיר "עד שעה" מוצעת לפי "משעה" (סוף הפער שמכיל אותה). כשמסופק, "עד שעה"
   * מתעדכן ריאקטיבית כל עוד לא נגעו בו - סימטרי ל-suggestExit של PairForm.
   */
  suggestAbsentTo?: (absentFrom: string) => string
}

export function OnesPeriodForm({
  defaultValues,
  seder,
  onSubmit,
  onCancel,
  isSubmitting,
  error,
  submitLabel = 'שמור',
  suggestedFields,
  checkConflict,
  excludeOnesId,
  suggestAbsentTo,
}: OnesPeriodFormProps) {
  const sederStart = formatHMS(seder.start_time)
  const sederEnd = formatHMS(seder.end_time)
  const sederStartHM = formatHM(seder.start_time)
  const sederEndHM = formatHM(seder.end_time)
  const sederStartSec = timeToSeconds(seder.start_time)
  const sederEndSec = timeToSeconds(seder.end_time)

  const {
    register,
    control,
    handleSubmit,
    watch,
    setError,
    setValue,
    getValues,
    formState: { errors, dirtyFields },
  } = useForm<OnesPeriodFormValues>({
    mode: 'onChange',
    defaultValues: {
      absent_from: defaultValues?.absent_from ? formatHMS(defaultValues.absent_from) : sederStart,
      absent_to: defaultValues?.absent_to ? formatHMS(defaultValues.absent_to) : sederEnd,
      reason: defaultValues?.reason ?? '',
    },
  })

  useEffect(() => {
    if (!error?.fields) return
    Object.entries(error.fields).forEach(([field, message]) => {
      if ((field === 'absent_from' || field === 'absent_to' || field === 'reason') && message) {
        setError(field, { message })
      }
    })
  }, [error, setError])

  const absentFrom = watch('absent_from')
  const absentTo = watch('absent_to')

  const absentToDirty = !!dirtyFields.absent_to
  useEffect(() => {
    if (!suggestAbsentTo || absentToDirty) return
    const next = suggestAbsentTo(absentFrom)
    if (next && next !== getValues('absent_to')) {
      setValue('absent_to', next, { shouldDirty: false })
    }
  }, [absentFrom, absentToDirty, suggestAbsentTo, setValue, getValues])

  const derivedType =
    absentFrom && absentTo
      ? deriveOnesType(timeToSeconds(absentFrom), timeToSeconds(absentTo), {
          startSec: sederStartSec,
          endSec: sederEndSec,
        })
      : 'partial'

  const conflict =
    checkConflict && absentFrom && absentTo
      ? checkConflict(absentFrom, absentTo, excludeOnesId)
      : null
  const conflictMessage = conflict
    ? conflict.kind === 'ones'
      ? 'חופף עם תקופת אונס קיימת'
      : 'חופף עם נוכחות קיימת'
    : null

  const suggestClass = (field: OnesTimeField) =>
    suggestedFields?.includes(field) && !dirtyFields[field]
      ? SUGGEST_TINT_CLASS
      : undefined

  const submit = async (values: OnesPeriodFormValues) => {
    await onSubmit({
      ones_type: deriveOnesType(
        timeToSeconds(values.absent_from),
        timeToSeconds(values.absent_to),
        { startSec: sederStartSec, endSec: sederEndSec },
      ),
      absent_from: values.absent_from,
      absent_to: values.absent_to,
      reason: values.reason.trim() || undefined,
    })
  }

  return (
    <form onSubmit={handleSubmit(submit)} className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-3">
        <FormField label="משעה" error={errors.absent_from}>
          <Controller
            control={control}
            name="absent_from"
            rules={{
              required: 'שדה חובה',
              validate: (v) => {
                if (v < sederStart) return `לא לפני תחילת הסדר (${sederStartHM})`
                return true
              },
            }}
            render={({ field }) => (
              <TimeField
                aria-label="משעה"
                value={field.value}
                onChange={field.onChange}
                className={suggestClass('absent_from')}
              />
            )}
          />
        </FormField>
        <FormField label="עד שעה" error={errors.absent_to}>
          <Controller
            control={control}
            name="absent_to"
            rules={{
              required: 'שדה חובה',
              validate: (v, formValues) => {
                if (v > sederEnd) return `לא אחרי סיום הסדר (${sederEndHM})`
                if (v <= formValues.absent_from) return 'חייב להיות אחרי "משעה"'
                return true
              },
            }}
            render={({ field }) => (
              <TimeField
                aria-label="עד שעה"
                value={field.value}
                onChange={field.onChange}
                className={suggestClass('absent_to')}
              />
            )}
          />
        </FormField>
      </div>

      {conflictMessage && (
        <div className="rounded-md bg-(--color-danger-bg) px-2.5 py-1.5 text-xs text-(--color-danger-text)">
          {conflictMessage}
        </div>
      )}

      <div className="rounded-lg border border-(--color-border) bg-(--color-bg-app) px-3 py-2 text-sm text-(--color-text-muted)">
        {derivedType === 'regular'
          ? `ייסומן כ: היעדרות מלאה (כל הסדר ${sederStartHM}-${sederEndHM})`
          : 'ייסומן כ: היעדרות חלקית'}
      </div>

      <FormField label="סיבה (אופציונלי)" error={errors.reason}>
        <textarea
          rows={2}
          className={`${formInputClass} resize-y`}
          placeholder="לדוגמה: מחלה, לוויה..."
          {...register('reason')}
        />
      </FormField>

      <FormError error={error} />
      <FormFooter
        onCancel={onCancel}
        isSubmitting={isSubmitting}
        submitLabel={submitLabel}
        disabled={!!conflict}
      />
    </form>
  )
}
