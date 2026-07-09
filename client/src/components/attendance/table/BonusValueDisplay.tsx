import { Check } from 'lucide-react'
import type { BonusAvailable, BonusReported } from '../../../types/bonus.type'

type BonusValueDisplayProps = {
  bonus: BonusAvailable
  /** דיווח קיים, או null/undefined אם אין דיווח. */
  report: BonusReported | null | undefined
}

/**
 * תצוגה טהורה read-only של ערך בונוס בטבלה.
 *
 * - `boolean` מדווח → V ירוק קטן.
 * - `boolean` ללא דיווח → "—" אפור.
 * - `select` מדווח → chip צבעוני עם ה-label של האופציה.
 * - `select` ללא דיווח → "—" אפור.
 *
 * Reusable: שימושי בכל מקום שצריך להציג ערך בונוס בלי לערוך —
 * טבלת נוכחות שבועית, סיכומי דשבורד, מודאלים של avreich, וכו'.
 */
export function BonusValueDisplay({ bonus, report }: BonusValueDisplayProps) {
  const reported = report != null

  if (bonus.value_type === 'boolean') {
    if (reported) {
      return (
        <span
          className="inline-flex h-5 w-5 items-center justify-center rounded bg-green-100 text-green-700"
          title={bonus.name}
          aria-label={`${bonus.name}: דווח`}
        >
          <Check size={12} strokeWidth={3} />
        </span>
      )
    }
    return (
      <span
        className="inline-flex h-5 w-5 items-center justify-center text-xs text-(--color-text-muted)"
        aria-label={`${bonus.name}: לא דווח`}
      >
        —
      </span>
    )
  }

  // select
  if (reported) {
    const opt = bonus.options.find((o) => o.value === report.value)
    const label = opt?.label ?? report.value ?? '—'
    return (
      <span
        className="inline-flex items-center rounded bg-(--color-primary-soft) px-2 py-0.5 text-xs font-medium text-(--color-primary)"
        title={`${bonus.name}: ${label}`}
      >
        {label}
      </span>
    )
  }
  return (
    <span
      className="inline-flex h-5 items-center text-xs text-(--color-text-muted)"
      aria-label={`${bonus.name}: לא דווח`}
    >
      —
    </span>
  )
}
