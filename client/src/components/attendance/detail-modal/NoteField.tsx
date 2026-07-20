import type { FieldError, UseFormRegisterReturn } from 'react-hook-form'
import { FormField } from '../../ui/FormField'
import { formInputClass } from '../../ui/formStyles'

type NoteFieldProps = {
  label: string
  error?: FieldError
  placeholder?: string
  rows?: number
  /** classes נוספים (למשל min-h/resize) בנוסף ל-formInputClass הבסיסי. */
  className?: string
  registration: UseFormRegisterReturn
}

/**
 * textarea ממותג-ידידותי-לטקסט-ארוך, משותף להערת-נוכחות (PairForm) וסיבת-אונס
 * (OnesPeriodForm). גדל-אוטומטית לפי התוכן דרך `field-sizing-content` (native,
 * בלי JS) בין רצפה (~2 שורות) לתקרה (~10 שורות) - מעבר לכך גולל פנימית; לכן
 * `resize-none` (הידית הידנית מיותרת).
 */
export function NoteField({
  label,
  error,
  placeholder,
  rows,
  className,
  registration,
}: NoteFieldProps) {
  return (
    <FormField label={label} error={error}>
      <textarea
        rows={rows}
        className={[
          formInputClass,
          'field-sizing-content resize-none min-h-[2lh] max-h-[10lh]',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
        placeholder={placeholder}
        {...registration}
      />
    </FormField>
  )
}
