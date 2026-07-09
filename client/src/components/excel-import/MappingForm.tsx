import { Controller, useForm } from 'react-hook-form'
import { FormField } from '../ui/FormField'
import type { ExcelFieldDefinition } from '../../types/excelImport.type'
import { UNMAPPED_SENTINEL } from '../../hooks/useExcelImport'

type MappingFormProps<TPayload> = {
  fields: ExcelFieldDefinition<TPayload>[]
  headers: string[]
  defaultMapping: Record<string, string | null>
  onBack: () => void
  onSubmit: (mapping: Record<string, string | null>) => void
}

const selectClassName =
  'w-full rounded-lg border border-(--color-border) bg-(--color-bg-surface) px-3 py-2.5 text-sm text-(--color-text-primary) outline-none transition focus:border-(--color-primary) focus:ring-2 focus:ring-(--color-primary-soft)'

function guessMapping<TPayload>(
  fields: ExcelFieldDefinition<TPayload>[],
  headers: string[],
  existing: Record<string, string | null>,
): Record<string, string> {
  const used = new Set<string>()
  const result: Record<string, string> = {}
  for (const field of fields) {
    const fromExisting = existing[field.key]
    if (fromExisting && fromExisting !== UNMAPPED_SENTINEL && headers.includes(fromExisting)) {
      result[field.key] = fromExisting
      used.add(fromExisting)
      continue
    }
    const exact = headers.find((h) => h === field.label && !used.has(h))
    if (exact) {
      result[field.key] = exact
      used.add(exact)
      continue
    }
    result[field.key] = UNMAPPED_SENTINEL
  }
  return result
}

export function MappingForm<TPayload>({
  fields,
  headers,
  defaultMapping,
  onBack,
  onSubmit,
}: MappingFormProps<TPayload>) {
  const defaults = guessMapping(fields, headers, defaultMapping)

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<Record<string, string>>({
    defaultValues: defaults,
  })

  const submit = (values: Record<string, string>) => {
    const mapping: Record<string, string | null> = {}
    for (const field of fields) {
      const value = values[field.key]
      mapping[field.key] = value && value !== UNMAPPED_SENTINEL ? value : null
    }
    onSubmit(mapping)
  }

  return (
    <form className="flex flex-col gap-4" onSubmit={handleSubmit(submit)}>
      <p className="text-sm text-(--color-text-secondary)">
        התאם לכל שדה ביעד את העמודה התואמת בקובץ שהעלת.
      </p>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {fields.map((field) => (
          <FormField
            key={field.key}
            label={field.label}
            required={field.required}
            error={errors[field.key]}
          >
            <Controller
              control={control}
              name={field.key}
              rules={
                field.required
                  ? {
                      validate: (value) =>
                        value && value !== UNMAPPED_SENTINEL
                          ? true
                          : `יש לבחור עמודה עבור "${field.label}"`,
                    }
                  : undefined
              }
              render={({ field: rhf }) => (
                <select {...rhf} className={selectClassName}>
                  <option value={UNMAPPED_SENTINEL}>— אל תייבא —</option>
                  {headers.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              )}
            />
          </FormField>
        ))}
      </div>

      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center justify-center rounded-lg border border-(--color-border) bg-(--color-bg-surface) px-4 py-2 text-sm font-medium text-(--color-text-secondary) transition hover:bg-(--color-primary-soft)"
        >
          חזור
        </button>
        <button
          type="submit"
          className="inline-flex items-center justify-center rounded-lg bg-(--color-primary) px-4 py-2 text-sm font-medium text-white transition hover:bg-(--color-primary-hover)"
        >
          המשך לתצוגה מקדימה
        </button>
      </div>
    </form>
  )
}
