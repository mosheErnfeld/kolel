import type { FieldError } from 'react-hook-form'

type FormFieldProps = {
  label: string
  error?: FieldError
  required?: boolean
  children: React.ReactNode
}

export function FormField({ label, error, required = false, children }: FormFieldProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-sm font-medium text-(--color-text-secondary)">
        {label}
        {required ? ' *' : ''}
      </label>
      {children}
      {error && (
        <span className="text-xs text-(--color-danger-text)">{error.message}</span>
      )}
    </div>
  )
}
