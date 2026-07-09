type AvreichimListTopContentProps = {
  totalCount: number;
  includeInactive: boolean;
  onToggleInactive: () => void;
  onAddClick: () => void;
  onImportClick: () => void;
};

export function AvreichimListTopContent({
  totalCount,
  includeInactive,
  onToggleInactive,
  onAddClick,
  onImportClick,
}: AvreichimListTopContentProps) {
  const title =
    totalCount > 0 ? `רשימת אברכים (${totalCount})` : "רשימת אברכים";

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
      <h2 className="text-xl font-semibold text-(--color-text-primary)">
        {title}
      </h2>
      <div className="flex shrink-0 items-center gap-2 sm:mt-0.5">
        <button
          type="button"
          onClick={onToggleInactive}
          aria-pressed={includeInactive}
          className={`inline-flex items-center justify-center rounded-lg border px-4 py-2 text-sm font-medium transition ${
            includeInactive
              ? "border-(--color-primary) bg-(--color-primary-soft) text-(--color-primary)"
              : "border-(--color-border) bg-(--color-bg-surface) text-(--color-text-secondary) hover:bg-(--color-primary-soft)"
          }`}
        >
          כולל לא פעילים
        </button>
        <button
          type="button"
          onClick={onImportClick}
          className="inline-flex items-center justify-center rounded-lg border border-(--color-border) bg-(--color-bg-surface) px-4 py-2 text-sm font-medium text-(--color-text-secondary) transition hover:bg-(--color-primary-soft)"
        >
          יבוא מאקסל
        </button>
        <button
          type="button"
          onClick={onAddClick}
          className="inline-flex items-center justify-center rounded-lg bg-(--color-primary) px-4 py-2 text-sm font-medium text-white transition hover:bg-(--color-primary-hover)"
        >
          הוסף אברך
        </button>
      </div>
    </div>
  );
}
