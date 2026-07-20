/** גוון-רקע עדין לשדה שהערך בו "מוצע" - עד שהמשתמש עורך אותו בפועל. */
export const SUGGEST_TINT_CLASS = 'bg-(--color-primary-soft)'

/**
 * מקור-אמת יחיד לגוון-ההצעה: שדה מקבל את `SUGGEST_TINT_CLASS` כשהוא ברשימת
 * השדות-המוצעים וטרם נערך (`dirtyFields`). משותף ל-PairForm/OnesPeriodForm.
 * `dirtyFields` מוטב-כדי לקבל את `formState.dirtyFields` של RHF כמות-שהוא,
 * ללא צורך להתאים לטיפוס-ה-DeepMap המדויק שלו.
 */
export function suggestClass<TField extends string>(
  field: TField,
  suggestedFields: TField[] | undefined,
  dirtyFields: Partial<Record<TField, unknown>>,
): string | undefined {
  return suggestedFields?.includes(field) && !dirtyFields[field]
    ? SUGGEST_TINT_CLASS
    : undefined
}
