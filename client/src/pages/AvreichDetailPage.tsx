import { useParams, Link } from "react-router-dom";
import { useAvreichByIdQuery } from "../react-query/avreichim/useAvreichimQuery";
import { LoadingPage } from "../components/LoadingPage";

export function AvreichDetailPage() {
  const { id } = useParams<{ id: string }>();
  const {
    data: avreich,
    isSuccess,
    isLoading,
    isError,
    error,
  } = useAvreichByIdQuery(id ?? "");

  if (isLoading) {
    return <LoadingPage message="טוען פרטי האברך..." />;
  }

  if (isError) {
    return <div>
      <section className="rounded-xl border border-(--color-border) bg-(--color-bg-surface) p-7 shadow-sm">
        <Link to="/avreichim" className="text-sm text-(--color-primary) transition hover:underline">
          ← חזרה לרשימת אברכים
        </Link>
      </section>
      <div className="rounded-xl border border-(--color-border) bg-(--color-bg-surface) p-7 shadow-sm">
        <h2 className="mb-2 text-xl font-semibold text-(--color-text-primary)">
          {error?.message ?? 'שגיאה בטעינת הנתונים'}
        </h2>
      </div>
    </div>;
  }

  if (isSuccess) {
    console.log(avreich);
  }

  return (
    <div className="flex flex-col gap-4">
      <section className="rounded-xl border border-(--color-border) bg-(--color-bg-surface) p-7 shadow-sm">
        <Link to="/avreichim" className="text-sm text-(--color-primary) transition hover:underline">
          ← חזרה לרשימת אברכים
        </Link>

        <h2 className="mb-2 text-xl font-semibold text-(--color-text-primary)">
          פרטי אברך {id ? `#${avreich?.id}` : ""}
          {avreich?.first_name} {avreich?.last_name} {avreich?.personal_code} {avreich?.id_number} {avreich?.phone} {avreich?.email} {avreich?.city} {avreich?.street} {avreich?.house_number} {avreich?.note}
        </h2>
        <div className="rounded-lg border border-(--color-border) bg-(--color-bg-app) p-4 text-sm text-(--color-text-secondary)">
          <p className="mb-2 font-medium text-(--color-text-primary)">
            פרטים אישיים: שם, קוד אישי, ת.ז., טלפון, אימייל, כתובת, הערות
          </p>
          <ul className="list-inside list-disc space-y-1">
            <li>
              פרטים אישיים: שם, קוד אישי, ת.ז., טלפון, אימייל, כתובת, הערות
            </li>
            <li>סדרים משויכים: רשימת הסדרים שהאברך רשום אליהם</li>
            <li>היסטוריית נוכחות: כל כניסות ויציאות לפי תאריך וסדר</li>
            <li>אפשרות לערוך פרטים ולנהל שיוך לסדרים</li>
          </ul>
        </div>

      </section>
    </div>
  );
}
