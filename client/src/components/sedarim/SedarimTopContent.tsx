type SedarimTopContentProps = {
  onAddClick: () => void
}

export function SedarimTopContent({ onAddClick }: SedarimTopContentProps) {
  return (
    <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
      <div className="min-w-0">
        <h2 className="text-xl font-semibold text-(--color-text-primary)">סדרים</h2>
        <p className="mt-1 text-sm text-(--color-text-secondary)">
          ניהול סדרי הלימוד, מדיניות ושיוך אברכים.
        </p>
      </div>
      <button
        type="button"
        onClick={onAddClick}
        className="inline-flex shrink-0 items-center justify-center rounded-lg bg-(--color-primary) px-4 py-2 text-sm font-medium text-white transition hover:bg-(--color-primary-hover) sm:mt-0.5"
      >
        + הוספת סדר
      </button>
    </div>
  )
}
