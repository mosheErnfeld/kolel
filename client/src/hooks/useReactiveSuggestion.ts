import { useEffect } from 'react'
import type { FieldPath, FieldValues, UseFormGetValues, UseFormSetValue } from 'react-hook-form'

type UseReactiveSuggestionOptions<TFieldValues extends FieldValues> = {
  /** הערך-המקור שממנו נגזרת ההצעה (למשל שעת-כניסה / "משעה"). */
  source: string
  /** השדה שמתעדכן ריאקטיבית כל עוד לא נגעו בו. */
  targetField: FieldPath<TFieldValues>
  /** true כשהיעד נערך ידנית - אז מפסיקים לעדכן אותו אוטומטית. */
  targetDirty: boolean
  /** מחשב את הערך-המוצע מה-source; כשלא מסופק, אין הצעה-ריאקטיבית. */
  suggestFn?: (source: string) => string
  setValue: UseFormSetValue<TFieldValues>
  getValues: UseFormGetValues<TFieldValues>
  /**
   * true: מתעלם מהצעה ריקה ולא מעדכן (כמו suggestAbsentTo ב-OnesPeriodForm).
   * false (ברירת-מחדל): מעדכן גם לערך ריק (כמו suggestExit ב-PairForm).
   */
  skipEmptySuggestion?: boolean
}

/**
 * sync ריאקטיבי source->target כל עוד היעד לא dirty - מקור-אמת אחד
 * ל-suggestExit (PairForm) ו-suggestAbsentTo (OnesPeriodForm).
 */
export function useReactiveSuggestion<TFieldValues extends FieldValues>({
  source,
  targetField,
  targetDirty,
  suggestFn,
  setValue,
  getValues,
  skipEmptySuggestion = false,
}: UseReactiveSuggestionOptions<TFieldValues>) {
  useEffect(() => {
    if (!suggestFn || targetDirty) return
    const next = suggestFn(source)
    if (skipEmptySuggestion && !next) return
    if (next !== getValues(targetField)) {
      setValue(targetField, next as never, { shouldDirty: false })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source, targetDirty, suggestFn, setValue, getValues])
}
