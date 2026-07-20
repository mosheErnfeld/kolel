import { Controller, useForm } from 'react-hook-form'
import { FormField } from '../../ui/FormField'
import { FormError } from '../../ui/FormError'
import { FormFooter } from '../../ui/FormFooter'
import { TimeField } from '../../ui/TimeField'
import { formatHMS, formatHM, timeToSeconds } from '../../../utils/time'
import { deriveOnesType, type OverlapConflict } from '../../../utils/dayReportSlots'
import type { ReportOnesPayload, SederTimeRange, UpdateOnesPayload } from '../../../types/attendance.type'
import type { ApiError } from '../../../api/apiError'
import { suggestClass } from './suggestField'
import { ConflictBanner } from './ConflictBanner'
import { NoteField } from './NoteField'
import { useFormServerErrors } from '../../../hooks/useFormServerErrors'
import { useReactiveSuggestion } from '../../../hooks/useReactiveSuggestion'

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

  useFormServerErrors(error, setError, ['absent_from', 'absent_to', 'reason'])

  const absentFrom = watch('absent_from')
  const absentTo = watch('absent_to')

  const absentToDirty = !!dirtyFields.absent_to
  useReactiveSuggestion({
    source: absentFrom,
    targetField: 'absent_to',
    targetDirty: absentToDirty,
    suggestFn: suggestAbsentTo,
    setValue,
    getValues,
    skipEmptySuggestion: true,
  })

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

  const submit = async (values: OnesPeriodFormValues) => {
    await onSubmit({
      ones_type: deriveOnesType(
        timeToSeconds(values.absent_from),
        timeToSeconds(values.absent_to),
        { startSec: sederStartSec, endSec: sederEndSec },
      ),
      absent_from: values.absent_from,
      absent_to: values.absent_to,
      reason: values.reason.trim() || null,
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
                className={suggestClass('absent_from', suggestedFields, dirtyFields)}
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
                className={suggestClass('absent_to', suggestedFields, dirtyFields)}
              />
            )}
          />
        </FormField>
      </div>

      <ConflictBanner conflict={conflict} />

      <div className="rounded-lg border border-(--color-border) bg-(--color-bg-app) px-3 py-2 text-sm text-(--color-text-muted)">
        {derivedType === 'regular'
          ? `ייסומן כ: היעדרות מלאה (כל הסדר ${sederStartHM}-${sederEndHM})`
          : 'ייסומן כ: היעדרות חלקית'}
      </div>

      <NoteField
        label="סיבה (אופציונלי)"
        error={errors.reason}
        placeholder="לדוגמה: מחלה, לוויה..."
        rows={2}
        registration={register('reason')}
      />

      <FormError error={error} />
      <FormFooter
        onCancel={onCancel}
        isSubmitting={isSubmitting}
        submitLabel={submitLabel}
        size="sm"
        disabled={!!conflict}
      />
    </form>
  )
}
