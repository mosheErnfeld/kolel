import { useEffect, useState, type ReactNode } from 'react'
import { Loader2 } from 'lucide-react'

type LoadingOverlayProps = {
  /** true כאשר מוצגים נתונים ישנים (placeholder) בזמן טעינת נתונים חדשים. */
  active: boolean
  children: ReactNode
}

const SHOW_DELAY_MS = 200

/**
 * עוטף תוכן (טבלה/תצוגה) שמוצג עם נתונים ישנים (`isPlaceholderData`) בזמן מעבר
 * בין תאריך/סדר/תקופה. מעמעם את התוכן, חוסם אינטראקציה איתו (כדי שלא יתבצע
 * דיווח/פעולה על הקשר הלא-נכון), ומציג spinner - הכל בעיכוב קצר כדי למנוע
 * הבהוב ברשת מהירה שבה `active` נדלק ונכבה כמעט מיד.
 */
export function LoadingOverlay({ active, children }: LoadingOverlayProps) {
  const [show, setShow] = useState(false)

  // איפוס מיידי כש-active הופך ל-false מתבצע ב-render (לא ב-effect) כדי לא
  // לגרום ל-render מדורג מיותר. תבנית זהה ל-prevSederId ב-useAttendanceWeekly.ts.
  const [prevActive, setPrevActive] = useState(active)
  if (active !== prevActive) {
    setPrevActive(active)
    if (!active) setShow(false)
  }

  useEffect(() => {
    if (!active) return
    const timer = setTimeout(() => setShow(true), SHOW_DELAY_MS)
    return () => clearTimeout(timer)
  }, [active])

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <div
        className={`flex min-h-0 flex-1 flex-col transition-opacity ${
          show ? 'pointer-events-none opacity-50' : ''
        }`}
        aria-busy={show}
      >
        {children}
      </div>
      {show && (
        <div
          className="absolute inset-0 grid place-items-center"
          role="status"
          aria-label="מעדכן נתונים..."
        >
          <Loader2 className="h-6 w-6 animate-spin text-(--color-primary)" />
        </div>
      )}
    </div>
  )
}
