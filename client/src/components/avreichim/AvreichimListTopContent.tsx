type AvreichimListTopContentProps = {
  onAddClick: () => void;
};

export function AvreichimListTopContent({
  onAddClick,
}: AvreichimListTopContentProps) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <div className="min-w-0">
          <h2 className="text-xl font-semibold text-(--color-text-primary)">
            רשימת אברכים
          </h2>
          <p className="mt-1 text-sm text-(--color-text-secondary)">
            צפייה, סינון וניהול פעולות אברכים מתוך טבלת הנתונים.
          </p>
        </div>
        <button
          type="button"
          onClick={onAddClick}
          className="inline-flex shrink-0 items-center justify-center rounded-lg bg-(--color-primary) px-4 py-2 text-sm font-medium text-white transition hover:bg-(--color-primary-hover) sm:mt-0.5"
        >
          הוסף אברך
        </button>
      </div>
      {/* <div className="rounded-lg border border-(--color-border) bg-(--color-bg-app) p-4 text-sm text-(--color-text-secondary)">
        <p className="mb-2 font-medium text-(--color-text-primary)">
          תוכנית הדף (לפי תכנון UX):
        </p>
        <ul className="list-inside list-disc space-y-1">
          <li>
            טבלת AG Grid עם כל העמודות: קוד אישי, שם, ת.ז., טלפון, אימייל, עיר,
            רחוב, מספר בית, הערות, סטטוס, סדרים משויכים
          </li>
          <li>
            כפתור &quot;הוסף אברך&quot; – מודל טופס להוספת אברך חדש (כבר קיים)
          </li>
          <li>
            כפתור &quot;ערוך&quot; לכל שורה – מודל טופס נפרד לעריכת פרטי אברך
          </li>
          <li>
            כפתור &quot;נהל סדרים&quot; – מודל טופס נפרד לשיוך אברך לסדרים (בחירת
            סדר א׳ / ב׳ / ג׳)
          </li>
          <li>חיפוש וסינון – מובנים ב־AG Grid</li>
        </ul>
      </div> */}
    </div>
  );
}
