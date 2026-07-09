import type { ReactNode } from 'react'
import { Controller, type UseFormRegister, type FieldErrors, type Control } from 'react-hook-form'
import { FormField } from '../ui/FormField'
import { frequencyLabel, scopeLabel, valueTypeLabel } from '../../utils/bonusLabels'
import type {
  BonusTypeFormValues,
  BonusTypePosition,
} from '../../types/bonusType.type'
import type { BonusFrequency, BonusScope, BonusValueType } from '../../types/bonus.type'

const FREQUENCIES: BonusFrequency[] = ['daily', 'weekly', 'monthly', 'one_time']
const SCOPES: BonusScope[] = ['per_avreich', 'per_seder']
const VALUE_TYPES: BonusValueType[] = ['boolean', 'select']

const inputClassName =
  'rounded-lg border border-(--color-border) bg-(--color-bg-surface) px-3 py-2.5 text-sm text-(--color-text-primary) outline-none transition focus:border-(--color-primary) focus:ring-2 focus:ring-(--color-primary-soft) disabled:cursor-not-allowed disabled:opacity-60'

type ExistingBonusOption = { id: number; name: string }

type BonusTypeBasicFieldsProps = {
  register: UseFormRegister<BonusTypeFormValues>
  control: Control<BonusTypeFormValues>
  errors: FieldErrors<BonusTypeFormValues>
  /** כש-true, השדות frequency/scope/value_type ננעלים (כשיש דיווחים קיימים) */
  disabledLockedFields?: boolean
  /** רשימת בונוסים קיימים — מיועד ל-select של position */
  existingBonuses: ExistingBonusOption[]
  /** מזהה הבונוס הנוכחי (ב-Edit) — לסינון מהאופציות של "אחרי" */
  currentId?: number
  /**
   * תוכן אופציונלי שמוצג בין הגריד לבין שדה התיאור.
   * משמש את Add Modal להציג עורך אופציות inline (כש-value_type='select')
   * כדי שהקשר בין סוג הערך לבין האופציות יהיה ויזואלי.
   */
  slotBeforeDescription?: ReactNode
}

function encodePosition(pos: BonusTypePosition): string {
  if (pos.type === 'start') return 'start'
  if (pos.type === 'end') return 'end'
  return `after:${pos.after_id}`
}

function decodePosition(value: string): BonusTypePosition {
  if (value === 'start') return { type: 'start' }
  if (value === 'end') return { type: 'end' }
  const m = /^after:(\d+)$/.exec(value)
  if (m) return { type: 'after', after_id: Number(m[1]) }
  return { type: 'end' }
}

export function BonusTypeBasicFields({
  register,
  control,
  errors,
  disabledLockedFields = false,
  existingBonuses,
  currentId,
  slotBeforeDescription,
}: BonusTypeBasicFieldsProps) {
  const lockedTooltip = disabledLockedFields
    ? 'לא ניתן לשנות — קיימים דיווחים לסוג זה'
    : undefined

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <FormField label="שם" error={errors.name} required>
          <input
            className={inputClassName}
            placeholder="לדוגמה: השלמת מוסר"
            {...register('name', { required: 'שם הוא שדה חובה' })}
          />
        </FormField>

        <FormField label="תדירות" error={errors.frequency} required>
          <select
            className={inputClassName}
            disabled={disabledLockedFields}
            title={lockedTooltip}
            {...register('frequency', { required: 'תדירות היא שדה חובה' })}
          >
            {FREQUENCIES.map((f) => (
              <option key={f} value={f}>
                {frequencyLabel(f)}
              </option>
            ))}
          </select>
        </FormField>

        <FormField label="היקף (scope)" error={errors.scope} required>
          <select
            className={inputClassName}
            disabled={disabledLockedFields}
            title={lockedTooltip}
            {...register('scope', { required: 'scope הוא שדה חובה' })}
          >
            {SCOPES.map((s) => (
              <option key={s} value={s}>
                {scopeLabel(s)}
              </option>
            ))}
          </select>
        </FormField>

        <FormField label="סוג ערך" error={errors.value_type} required>
          <select
            className={inputClassName}
            disabled={disabledLockedFields}
            title={lockedTooltip}
            {...register('value_type', { required: 'סוג ערך הוא שדה חובה' })}
          >
            {VALUE_TYPES.map((v) => (
              <option key={v} value={v}>
                {valueTypeLabel(v)}
              </option>
            ))}
          </select>
        </FormField>

        <FormField label="מיקום בסדר התצוגה">
          <Controller
            control={control}
            name="position"
            render={({ field }) => {
              const afterCandidates = existingBonuses.filter(
                (b) => b.id !== currentId,
              )
              return (
                <select
                  className={inputClassName}
                  value={encodePosition(field.value)}
                  onChange={(e) => field.onChange(decodePosition(e.target.value))}
                >
                  <option value="start">בהתחלה</option>
                  {afterCandidates.map((b) => (
                    <option key={b.id} value={`after:${b.id}`}>
                      {`אחרי "${b.name}"`}
                    </option>
                  ))}
                  <option value="end">בסוף</option>
                </select>
              )
            }}
          />
        </FormField>
      </div>

      {slotBeforeDescription}

      <FormField label="תיאור" error={errors.description}>
        <textarea
          className="min-h-20 rounded-lg border border-(--color-border) bg-(--color-bg-surface) px-3 py-2.5 text-sm text-(--color-text-primary) outline-none transition focus:border-(--color-primary) focus:ring-2 focus:ring-(--color-primary-soft)"
          placeholder="הסבר קצר על מטרת הבונוס"
          {...register('description')}
        />
      </FormField>

      <label className="flex items-center gap-2 text-sm text-(--color-text-primary)">
        <input
          type="checkbox"
          className="h-4 w-4 rounded border-(--color-border)"
          {...register('is_active')}
        />
        <span>פעיל</span>
      </label>

      {disabledLockedFields && (
        <div className="rounded-md bg-(--color-primary-soft) px-3 py-2 text-xs text-(--color-text-secondary)">
          השדות "תדירות", "scope" ו"סוג ערך" נעולים כי קיימים דיווחים לסוג זה.
        </div>
      )}
    </div>
  )
}
