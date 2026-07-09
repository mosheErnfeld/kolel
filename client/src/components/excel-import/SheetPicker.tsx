type SheetPickerProps = {
  sheetNames: string[]
  rowCountBySheet: Record<string, number>
  onSelect: (name: string) => void
}

export function SheetPicker({ sheetNames, rowCountBySheet, onSelect }: SheetPickerProps) {
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-(--color-text-secondary)">
        בקובץ נמצאו כמה גיליונות. בחר את הגיליון לייבוא:
      </p>
      <ul className="flex flex-col gap-2">
        {sheetNames.map((name) => (
          <li key={name}>
            <button
              type="button"
              onClick={() => onSelect(name)}
              className="flex w-full items-center justify-between rounded-lg border border-(--color-border) bg-(--color-bg-surface) px-4 py-3 text-right transition hover:border-(--color-primary) hover:bg-(--color-primary-soft)"
            >
              <span className="font-medium text-(--color-text-primary)">{name}</span>
              <span className="text-xs text-(--color-text-muted)">
                {rowCountBySheet[name] ?? 0} שורות
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
