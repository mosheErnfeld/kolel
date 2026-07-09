import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { FormField } from '../../ui/FormField'
import { FormError } from '../../ui/FormError'
import { FormFooter } from '../../ui/FormFooter'
import { formInputClass } from '../../ui/formStyles'
import { TimeField } from '../../ui/TimeField'
import { formatHMS, formatHM } from '../../../utils/time'
import type { OverlapConflict } from '../../../utils/dayReportSlots'
import type { PairFormValues, SederTimeRange } from '../../../types/attendance.type'
import type { ApiError } from '../../../api/apiError'

const SUGGEST_TINT_CLASS = 'bg-(--color-primary-soft)'

type PairFormProps = {
  defaultValues: PairFormValues
  showNote: boolean
  isSubmitting: boolean
  error: ApiError | null
  onCancel: () => void
  onSubmit: (values: PairFormValues) => void
  submitLabel: string
  /** שדות שהערך בהם "מוצע" - מקבלים גוון עדין עד שעורכים אותם. */
  suggestedFields?: Array<keyof PairFormValues>
  /** מחזיר שעת-יציאה מוצעת לפי שעת-כניסה; כשמסופק, היציאה מתעדכנת ריאקטיבית כל עוד לא נגעו בה. */
  suggestExit?: (entryTime: string) => string
  /** שיקוף חפיפה בזמן-אמת מול נוכחות/אונס (בונה ההורה מהליבה). */
  checkConflict?: (
    entryTime: string,
    exitTime: string,
    excludeEntryId?: number | null,
  ) => OverlapConflict | null
  /** הזוג הנערך - מוחרג מבדיקת-החפיפה (null/undefined בהוספה). */
  excludeEntryId?: number | null
  /** גבולות הסדר לוולידציית-טווח ב-RHF (entry >= תחילה, exit <= סיום). */
  seder?: SederTimeRange
}


export function PairForm({
  defaultValues,
  showNote,
  isSubmitting,
  error,
  onCancel,
  onSubmit,
  submitLabel,
  suggestedFields,
  suggestExit,
  checkConflict,
  excludeEntryId,
  seder,
}: PairFormProps) {
  const {
    register,
    control,
    handleSubmit,
    setError,
    reset,
    watch,
    setValue,
    getValues,
    formState: { errors, dirtyFields },
  } = useForm<PairFormValues>({ mode: 'onChange', defaultValues })

  useEffect(() => {
    reset(defaultValues)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [defaultValues.entry_time, defaultValues.exit_time, defaultValues.note, reset])

  useEffect(() => {
    if (!error?.fields) return
    Object.entries(error.fields).forEach(([field, message]) => {
      if (field === 'entry_time' || field === 'exit_time' || field === 'note') {
        setError(field, { message })
      }
    })
  }, [error, setError])

  const entryTime = watch('entry_time')
  const exitDirty = !!dirtyFields.exit_time
  useEffect(() => {
    if (!suggestExit || exitDirty) return
    const next = suggestExit(entryTime)
    if (next !== getValues('exit_time')) {
      setValue('exit_time', next, { shouldDirty: false })
    }
  }, [entryTime, exitDirty, suggestExit, setValue, getValues])

  const suggestClass = (field: keyof PairFormValues) =>
    suggestedFields?.includes(field) && !dirtyFields[field]
      ? SUGGEST_TINT_CLASS
      : undefined

  const sederStart = seder ? formatHMS(seder.start_time) : null
  const sederEnd = seder ? formatHMS(seder.end_time) : null
  const sederStartHM = seder ? formatHM(seder.start_time) : ''
  const sederEndHM = seder ? formatHM(seder.end_time) : ''

  const exitTime = watch('exit_time')
  const conflict =
    checkConflict && entryTime
      ? checkConflict(entryTime, exitTime, excludeEntryId)
      : null
  const conflictMessage = conflict
    ? conflict.kind === 'ones'
      ? 'חופף עם תקופת אונס קיימת'
      : 'חופף עם נוכחות קיימת'
    : null

  return (
    <form className="flex flex-col gap-2" onSubmit={handleSubmit(onSubmit)}>
      <div className="grid grid-cols-2 gap-2">
        <FormField label="שעת כניסה" error={errors.entry_time} required>
          <Controller
            control={control}
            name="entry_time"
            rules={{
              required: 'שעת כניסה היא שדה חובה',
              validate: (v) => {
                if (sederStart && v && v < sederStart)
                  return `לא לפני תחילת הסדר (${sederStartHM})`
                return true
              },
            }}
            render={({ field }) => (
              <TimeField
                aria-label="שעת כניסה"
                value={field.value}
                onChange={field.onChange}
                className={suggestClass('entry_time')}
              />
            )}
          />
        </FormField>
        <FormField label="שעת יציאה" error={errors.exit_time}>
          <Controller
            control={control}
            name="exit_time"
            rules={{
              validate: (v) => {
                if (!v) return true
                const entry = getValues('entry_time')
                if (entry && v <= entry) return 'שעת יציאה חייבת להיות אחרי הכניסה'
                if (sederEnd && v > sederEnd)
                  return `לא אחרי סיום הסדר (${sederEndHM})`
                return true
              },
            }}
            render={({ field }) => (
              <TimeField
                aria-label="שעת יציאה"
                value={field.value}
                onChange={field.onChange}
                className={suggestClass('exit_time')}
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

      {showNote && (
        <FormField label="הערה" error={errors.note}>
          <textarea
            className={`min-h-16 ${formInputClass}`}
            placeholder="הערה (אופציונלי)"
            {...register('note')}
          />
        </FormField>
      )}

      <FormError error={error} />
      <FormFooter onCancel={onCancel} isSubmitting={isSubmitting} submitLabel={submitLabel} size="sm" disabled={!!conflict} />
    </form>
  )
}
