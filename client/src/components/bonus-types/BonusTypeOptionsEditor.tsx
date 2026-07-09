import { useFieldArray, type Control, type UseFormRegister, type FieldErrors } from 'react-hook-form'
import { Plus, Trash2 } from 'lucide-react'
import type { BonusTypeFormValues } from '../../types/bonusType.type'

const inputClassName =
  'rounded-lg border border-(--color-border) bg-(--color-bg-surface) px-3 py-2 text-sm text-(--color-text-primary) outline-none transition focus:border-(--color-primary) focus:ring-2 focus:ring-(--color-primary-soft) disabled:cursor-not-allowed disabled:opacity-60'

type BonusTypeOptionsEditorProps = {
  control: Control<BonusTypeFormValues>
  register: UseFormRegister<BonusTypeFormValues>
  errors: FieldErrors<BonusTypeFormValues>
}

export function BonusTypeOptionsEditor({
  control,
  register,
  errors,
}: BonusTypeOptionsEditorProps) {
  const { fields, append, remove } = useFieldArray({
    control,
    name: 'options',
  })

  const optionsError = errors.options as
    | { message?: string; root?: { message?: string } }
    | undefined
  const rootMessage = optionsError?.message ?? optionsError?.root?.message

  return (
    <div className="flex flex-col gap-3">
      {rootMessage && (
        <div className="rounded-md bg-(--color-danger-bg) px-3 py-2 text-xs font-medium text-(--color-danger-text)">
          {rootMessage}
        </div>
      )}
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-(--color-text-secondary)">
          הגדר את האפשרויות שיוצגו ב-dropdown בעת דיווח בונוס מסוג זה.
        </p>
        <button
          type="button"
          onClick={() =>
            append({
              value: '',
              label: '',
              display_order: fields.length,
              is_active: true,
            })
          }
          className="inline-flex items-center gap-1 rounded-lg border border-(--color-border) bg-(--color-bg-surface) px-3 py-1.5 text-xs font-medium text-(--color-text-secondary) transition hover:bg-(--color-primary-soft) hover:text-(--color-primary)"
        >
          <Plus className="h-3.5 w-3.5" />
          הוסף אופציה
        </button>
      </div>

      {fields.length === 0 && (
        <div className="rounded-lg border border-dashed border-(--color-border) px-3 py-6 text-center text-xs text-(--color-text-muted)">
          אין אופציות. לחץ על "הוסף אופציה" כדי להתחיל.
        </div>
      )}

      {fields.length > 0 && (
        <div className="flex flex-col gap-2">
          <div className="grid grid-cols-12 gap-2 px-1 text-xs text-(--color-text-muted)">
            <span className="col-span-3">value</span>
            <span className="col-span-4">label</span>
            <span className="col-span-2">סדר</span>
            <span className="col-span-2">פעיל</span>
            <span className="col-span-1"></span>
          </div>

          {fields.map((field, idx) => {
            const optionError = errors.options?.[idx]
            return (
              <div key={field.id} className="flex flex-col gap-1">
                <div className="grid grid-cols-12 items-center gap-2">
                  <input
                    className={`${inputClassName} col-span-3`}
                    placeholder="full"
                    {...register(`options.${idx}.value` as const, {
                      required: 'שדה חובה',
                      pattern: {
                        value: /^[a-z0-9_]+$/,
                        message: 'אנגלית קטנה/ספרות/קו תחתון',
                      },
                    })}
                  />
                  <input
                    className={`${inputClassName} col-span-4`}
                    placeholder="הצגה למשתמש"
                    {...register(`options.${idx}.label` as const, {
                      required: 'שדה חובה',
                    })}
                  />
                  <input
                    type="number"
                    className={`${inputClassName} col-span-2`}
                    {...register(`options.${idx}.display_order` as const, {
                      valueAsNumber: true,
                      min: { value: 0, message: '0+' },
                    })}
                  />
                  <label className="col-span-2 flex items-center gap-1.5 text-xs text-(--color-text-primary)">
                    <input
                      type="checkbox"
                      className="h-4 w-4 rounded border-(--color-border)"
                      {...register(`options.${idx}.is_active` as const)}
                    />
                    <span>פעיל</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => remove(idx)}
                    aria-label="מחק אופציה"
                    className="col-span-1 inline-flex h-9 w-9 items-center justify-center rounded-lg text-(--color-text-muted) transition hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                {(optionError?.value?.message || optionError?.label?.message || optionError?.display_order?.message) && (
                  <div className="flex flex-wrap gap-x-3 px-1 text-xs text-(--color-danger-text)">
                    {optionError?.value?.message && <span>value: {optionError.value.message}</span>}
                    {optionError?.label?.message && <span>label: {optionError.label.message}</span>}
                    {optionError?.display_order?.message && <span>סדר: {optionError.display_order.message}</span>}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
