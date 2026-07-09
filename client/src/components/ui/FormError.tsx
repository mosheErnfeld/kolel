import type { ApiError } from '../../api/apiError'

type FormErrorProps = {
  error: ApiError | null
}

export function FormError({ error }: FormErrorProps) {
  if (!error || error.fields) return null
  return (
    <div className="rounded-md bg-(--color-danger-bg) px-2.5 py-2 text-xs text-(--color-danger-text)">
      {error.message}
    </div>
  )
}
