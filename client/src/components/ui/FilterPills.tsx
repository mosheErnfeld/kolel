type FilterPillItem<TKey extends string> = {
  key: TKey
  label: string
  count?: number
}

type FilterPillsProps<TKey extends string> = {
  items: FilterPillItem<TKey>[]
  value: TKey
  onChange: (key: TKey) => void
}

export function FilterPills<TKey extends string>({
  items,
  value,
  onChange,
}: FilterPillsProps<TKey>) {
  return (
    <div className="mb-3 flex flex-wrap gap-2">
      {items.map(({ key, label, count }) => {
        const isSelected = value === key
        return (
          <button
            key={key}
            type="button"
            onClick={() => onChange(key)}
            className={[
              'flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium transition',
              isSelected
                ? 'border-(--color-primary) bg-(--color-primary-soft) text-(--color-primary)'
                : 'border-(--color-border) bg-(--color-bg-surface) text-(--color-text-secondary) hover:border-(--color-primary)/40 hover:bg-(--color-primary-soft)',
            ].join(' ')}
          >
            {label}
            {count !== undefined && <span className="text-xs opacity-60">{count}</span>}
          </button>
        )
      })}
    </div>
  )
}
