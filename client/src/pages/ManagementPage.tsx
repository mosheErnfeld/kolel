export function ManagementPage() {
  return (
    <section className="rounded-xl border border-(--color-border) bg-(--color-bg-surface) p-7 shadow-sm">
      <h2 className="mb-2 text-xl font-semibold text-(--color-text-primary)">ניהול</h2>
      <div className="rounded-lg border border-(--color-border) bg-(--color-bg-app) p-4 text-sm text-(--color-text-secondary)">
        <p className="mb-2 font-medium text-(--color-text-primary)">תוכנית הדף (לפי תכנון UX):</p>
        <ul className="list-inside list-disc space-y-1">
          <li>טאבים או סקציות: &quot;טלפונים מורשים&quot; | &quot;משתמשים&quot;</li>
          <li>טלפונים מורשים: טבלת AG Grid (מספר, תיאור, סטטוס) + הוספה ועריכה – כל משתמש מחובר יכול לנהל</li>
          <li>משתמשים: טבלת AG Grid – Admin יכול להוסיף ולערוך משתמשים; משתמש רגיל רק צפייה + עריכת עצמו</li>
          <li>עריכת פרופיל עצמי: טופס לעדכון שם, אימייל, סיסמה</li>
        </ul>
      </div>
    </section>
  )
}
