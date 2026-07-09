import { formatHM } from '../../utils/time'
import { formInputClass } from './formStyles'

/**
 * שכבת-ערך טהורה (בלי React, בלי שעון) של TimeField - פענוח/פירמוט/כלל-הפליטה.
 * מקור-האמת לתצוגה הוא formatHM הקיים ב-utils/time.ts; שום פירמוט-inline כפול.
 */

/** תצוגת-דקות (`HH:MM`) עבור value (`HH:MM:SS`/`''`). */
function toDisplay(value: string): string {
  return value ? formatHM(value) : ''
}

/**
 * הלב של מודל "שמור-שניות-עד-שנוגעים": `displayHM` ריק -> `''`; `displayHM`
 * שלם וזהה לדקה שכבר ב-`incoming` -> מחזיר את `incoming` כמות-שהוא (השניות
 * המקוריות נשמרות); `displayHM` שלם ושונה -> `HH:MM:00` (הדקה נערכה בפועל).
 * הקלט ה-native מחזיר תמיד `HH:MM` שלם או `''`, ולכן אין צורך בטיפול בערך-חלקי.
 */
function emitValue(displayHM: string, incoming: string): string {
  if (displayHM === '') return ''
  if (incoming && toDisplay(incoming) === displayHM) return incoming
  return `${displayHM}:00`
}

type TimeFieldProps = {
  /** `HH:MM:SS` או `''`. */
  value: string
  /** נפלט תמיד `HH:MM:SS` תקין או `''` - לעולם לא ערך-חלקי/שגוי. */
  onChange: (next: string) => void
  className?: string
  'aria-label'?: string
}

/**
 * שדה-קלט זמן: `<input type="time">` מקומי (native) בדקות בלבד (`HH:MM`) - בלי
 * `step`, ולכן בלי שדה-שניות. מבוקר-לחלוטין וחסר-state: התצוגה נגזרת מ-`value`
 * (ה-prop מ-RHF), וכל שינוי פולט דרך `emitValue`. נושא/פולט `HH:MM:SS` במודל
 * "שמור-שניות-עד-שנוגעים": שניות מקוריות (לדוגמה מדיווח-טלפון) לא נחתכות עד
 * שעורכים בפועל את הדקה. `dir="ltr"` על השדה. מתחבר ל-RHF דרך `Controller`.
 */
export function TimeField({
  value,
  onChange,
  className,
  'aria-label': ariaLabel,
}: TimeFieldProps) {
  return (
    <input
      type="time"
      dir="ltr"
      aria-label={ariaLabel}
      value={toDisplay(value)}
      onChange={(e) => onChange(emitValue(e.target.value, value))}
      className={`${formInputClass}${className ? ` ${className}` : ''}`}
    />
  )
}
