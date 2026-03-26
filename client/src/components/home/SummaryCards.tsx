export function SummaryCards() {
  return (
    <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      <div className="rounded-xl border border-(--color-border) bg-(--color-bg-surface) p-5 shadow-sm">
        <h3 className="mb-2 text-lg font-semibold text-(--color-text-primary)">כרטיס לדוגמה 1</h3>
        <p className="text-sm text-(--color-text-secondary)">אפשר להחליף את הטקסט הזה ברכיבים אמיתיים.</p>
      </div>
      <div className="rounded-xl border border-(--color-border) bg-(--color-bg-surface) p-5 shadow-sm">
        <h3 className="mb-2 text-lg font-semibold text-(--color-text-primary)">כרטיס לדוגמה 2</h3>
        <p className="text-sm text-(--color-text-secondary)">מבנה מסודר שנותן בסיס לדשבורד.</p>
      </div>
      <div className="rounded-xl border border-(--color-border) bg-(--color-bg-surface) p-5 shadow-sm">
        <h3 className="mb-2 text-lg font-semibold text-(--color-text-primary)">כרטיס לדוגמה 3</h3>
        <p className="text-sm text-(--color-text-secondary)">כאן אפשר להוסיף קישורים או פעולות מרכזיות.</p>
      </div>
    </section>
  )
}

