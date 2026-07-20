import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { FormField } from '../../ui/FormField'
import { FormError } from '../../ui/FormError'
import { FormFooter } from '../../ui/FormFooter'
import { TimeField } from '../../ui/TimeField'
import { formatHMS, formatHM } from '../../../utils/time'
import type { OverlapConflict } from '../../../utils/dayReportSlots'
import type { PairFormValues, SederTimeRange } from '../../../types/attendance.type'
import type { ApiError } from '../../../api/apiError'
import { suggestClass } from './suggestField'
import { ConflictBanner } from './ConflictBanner'
import { NoteField } from './NoteField'
import { useFormServerErrors } from '../../../hooks/useFormServerErrors'
import { useReactiveSuggestion } from '../../../hooks/useReactiveSuggestion'

type PairFormProps = {
  defaultValues: PairFormValues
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
  }, [defaultValues.entry_time, defaultValues.exit_time, defaultValues.entry_note, reset])

  useFormServerErrors(error, setError, ['entry_time', 'exit_time', 'entry_note'])

  const entryTime = watch('entry_time')
  const exitDirty = !!dirtyFields.exit_time
  useReactiveSuggestion({
    source: entryTime,
    targetField: 'exit_time',
    targetDirty: exitDirty,
    suggestFn: suggestExit,
    setValue,
    getValues,
  })

  const sederStart = seder ? formatHMS(seder.start_time) : null
  const sederEnd = seder ? formatHMS(seder.end_time) : null
  const sederStartHM = seder ? formatHM(seder.start_time) : ''
  const sederEndHM = seder ? formatHM(seder.end_time) : ''

  const exitTime = watch('exit_time')
  const conflict =
    checkConflict && entryTime
      ? checkConflict(entryTime, exitTime, excludeEntryId)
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
                className={suggestClass('entry_time', suggestedFields, dirtyFields)}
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
                className={suggestClass('exit_time', suggestedFields, dirtyFields)}
              />
            )}
          />
        </FormField>
      </div>

      <ConflictBanner conflict={conflict} />

      <NoteField
        label="הערה (אופציונלי)"
        error={errors.entry_note}
        rows={2}
        registration={register('entry_note')}
      />

      <FormError error={error} />
      <FormFooter onCancel={onCancel} isSubmitting={isSubmitting} submitLabel={submitLabel} size="sm" disabled={!!conflict} />
    </form>
  )
}
