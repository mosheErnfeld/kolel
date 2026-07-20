import { useEffect } from 'react'
import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import type { ApiError } from '../api/apiError'

/**
 * ממפה שגיאות-שדה מהשרת (`ApiError.fields`) לשגיאות RHF - מקור-אמת אחד
 * ל-PairForm/OnesPeriodForm. ממופה רק שדות שברשימת `fields` של הטופס.
 */
export function useFormServerErrors<TFieldValues extends FieldValues>(
  error: ApiError | null,
  setError: UseFormSetError<TFieldValues>,
  fields: ReadonlyArray<Path<TFieldValues>>,
) {
  useEffect(() => {
    if (!error?.fields) return
    Object.entries(error.fields).forEach(([field, message]) => {
      if (message && (fields as readonly string[]).includes(field)) {
        setError(field as Path<TFieldValues>, { message })
      }
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [error, setError])
}
