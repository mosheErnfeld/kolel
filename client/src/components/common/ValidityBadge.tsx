import {
  describeValidity,
  type TemporalStatus,
  type ValidityInterval,
  type ValidityVocab,
} from '../../utils/validity'

/** צבעי ה-4 מצבים — מקור עיצוב יחיד לכל התגים (אברך + שיוך). */
const STATUS_STYLES: Record<TemporalStatus, string> = {
  future: 'bg-blue-100 text-blue-700',
  active: 'bg-(--color-success-bg) text-(--color-success-text)',
  ending: 'bg-amber-100 text-amber-700',
  ended: 'bg-(--color-danger-bg) text-(--color-danger-text)',
}

type ValidityBadgeProps = {
  interval: ValidityInterval
  today: string
  vocab: ValidityVocab
}

/**
 * תג סטטוס אחיד למרווח תוקף. הצבע/הצורה זהים בכל מקום; רק אוצר-המילים (vocab)
 * משתנה בין דומיינים (אברך / שיוך). כך התג של "פעיל בכולל" ושל "משויך לסדר"
 * הם אותו רכיב ממש.
 */
export function ValidityBadge({ interval, today, vocab }: ValidityBadgeProps) {
  const { status, label, title } = describeValidity(interval, today, vocab)
  return (
    <span
      title={title}
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_STYLES[status]}`}
    >
      {label}
    </span>
  )
}
