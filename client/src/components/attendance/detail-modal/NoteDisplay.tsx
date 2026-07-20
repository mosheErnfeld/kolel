import { useState } from 'react'

/**
 * מעל האורך הזה - או מעל 2 שורות-ממשיות (\n) - מציגים כפתור "הצג עוד" ומקפלים
 * ל-2 שורות. היוריסטיקה פשוטה (לא מדידת-DOM): גם טקסט קצר עם הרבה שורות-חדשות
 * היה מותח את הכרטיס, ולכן ספירת-השורות משלימה את סף-האורך.
 */
const CLAMP_THRESHOLD = 90
const CLAMP_LINES = 2

type NoteDisplayProps = {
  /** תווית-קידומת קצרה ("הערה" / "סיבה"). */
  label: string
  text: string
}

/**
 * תצוגת-הערה read-only משותפת - הערת-כניסה ב-`PairRow` וסיבת-אונס ב-`OnesPeriodCard`.
 * קומפקטית כברירת-מחדל (קיפול ל-2 שורות), עם כפתור נגיש להרחבה/כיווץ inline לטקסט
 * ארוך, כדי שכרטיס בודד לא ימתח את הרשימה כולה.
 */
export function NoteDisplay({ label, text }: NoteDisplayProps) {
  const [expanded, setExpanded] = useState(false)
  if (!text) return null

  const canToggle = text.length > CLAMP_THRESHOLD || text.split('\n').length > CLAMP_LINES

  return (
    <div className="mt-2 text-sm text-(--color-text-secondary)">
      <p className={`whitespace-pre-wrap ${!expanded && canToggle ? 'line-clamp-2' : ''}`}>
        <span className="text-xs text-(--color-text-muted)">{label}: </span>
        {text}
      </p>
      {canToggle && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="mt-0.5 text-xs font-medium text-(--color-primary) hover:underline"
        >
          {expanded ? 'הצג פחות' : 'הצג עוד'}
        </button>
      )}
    </div>
  )
}
