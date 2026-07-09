import { addDaysISO, formatDateHe } from './time'

/**
 * מודל "מרווח תוקף" משותף — לאברך-בכולל (avreich_active_periods) ולשיוך-לסדר
 * (avreich_sedarim). שניהם שורה עם valid_from + valid_to (nullable). הסיווג זהה
 * לשני הדומיינים — מקור-אמת יחיד, בלי פערים.
 */
export type TemporalStatus = 'future' | 'active' | 'ending' | 'ended'

export type ValidityInterval = {
  valid_from: string | null
  valid_to: string | null
}

/**
 * סיווג מרווח תוקף ביחס ל-`today` (גבול inclusive). כל התאריכים "YYYY-MM-DD",
 * ולכן השוואת מחרוזות נכונה.
 * - valid_from null    => ended (אין מרווח אפקטיבי)
 * - valid_from > today => future (עוד לא התחיל)
 * - valid_to null      => active (פתוח)
 * - valid_to >= today  => ending (פעיל עד התאריך כולל)
 * - אחרת               => ended
 */
export function getTemporalStatus(
  { valid_from, valid_to }: ValidityInterval,
  today: string,
): TemporalStatus {
  if (valid_from == null) return 'ended'
  if (valid_from > today) return 'future'
  if (valid_to == null) return 'active'
  if (valid_to >= today) return 'ending'
  return 'ended'
}

/** אוצר-מילים לכל דומיין: תווית + tooltip לכל מצב, מקבל את המרווח. */
export type ValidityVocab = Record<
  TemporalStatus,
  (interval: ValidityInterval) => { label: string; title?: string }
>

/** מחשב סטטוס + תווית + tooltip ממרווח, today, ואוצר-מילים. */
export function describeValidity(
  interval: ValidityInterval,
  today: string,
  vocab: ValidityVocab,
): { status: TemporalStatus; label: string; title?: string } {
  const status = getTemporalStatus(interval, today)
  return { status, ...vocab[status](interval) }
}

/** אוצר-מילים לאברך-בכולל. */
export const AVREICH_VOCAB: ValidityVocab = {
  active: () => ({ label: 'פעיל' }),
  future: (i) => ({
    label: `פעיל מ-${formatDateHe(i.valid_from)}`,
    title: `יהפוך לפעיל ב-${formatDateHe(i.valid_from)}`,
  }),
  ending: (i) => ({
    label: `פעיל עד ${formatDateHe(i.valid_to)}`,
    title: `פעיל עד ${formatDateHe(i.valid_to)} (כולל); לא פעיל החל מ-${formatDateHe(
      i.valid_to ? addDaysISO(i.valid_to, 1) : null,
    )}`,
  }),
  ended: () => ({ label: 'לא פעיל' }),
}

/** אוצר-מילים לשיוך-לסדר. */
export const ASSIGNMENT_VOCAB: ValidityVocab = {
  active: () => ({ label: 'משויך' }),
  future: (i) => ({
    label: `משויך מ-${formatDateHe(i.valid_from)}`,
    title: `יצורף לסדר ב-${formatDateHe(i.valid_from)}`,
  }),
  ending: (i) => ({
    label: `משויך עד ${formatDateHe(i.valid_to)}`,
    title: `משויך עד ${formatDateHe(i.valid_to)} (כולל); מוסר מהסדר החל מ-${formatDateHe(
      i.valid_to ? addDaysISO(i.valid_to, 1) : null,
    )}`,
  }),
  ended: () => ({ label: 'הוסר' }),
}
