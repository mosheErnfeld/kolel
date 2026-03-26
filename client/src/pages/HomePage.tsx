import { SummaryCards } from '../components/home/SummaryCards'

export function HomePage() {
  return (
    <>
      <section className="rounded-xl border border-(--color-border) bg-(--color-bg-surface) p-7 shadow-sm">
        <h2 className="mb-2 text-xl font-semibold text-(--color-text-primary)">נוכחות</h2>
        <div className="mb-4 rounded-lg border border-(--color-border) bg-(--color-bg-app) p-4 text-sm text-(--color-text-secondary)">
          <p className="mb-2 font-medium text-(--color-text-primary)">תוכנית הדף (לפי תכנון UX):</p>
          <ul className="list-inside list-disc space-y-1">
            <li>בחירת תאריך (DatePicker) – ברירת מחדל: היום</li>
            <li>4 טאבים: &quot;סדר א׳&quot; | &quot;סדר ב׳&quot; | &quot;סדר ג׳&quot; | &quot;הכל&quot; – צפייה לפי סדר או כולם ביחד</li>
            <li>בכל טאב: טבלה של אברכים המשויכים – מי נמצא (כניסה, יציאה, סך זמן) ומי חסר</li>
            <li>חישוב סך זמן: סכום כל פרקי הכניסה/יציאה בפועל</li>
            <li>תיקון ידני: כפתור &quot;הוסף דיווח&quot; / &quot;ערוך&quot; – הוספת או עריכת אירוע כניסה/יציאה</li>
          </ul>
        </div>
        <SummaryCards />
      </section>
    </>
  )
}

