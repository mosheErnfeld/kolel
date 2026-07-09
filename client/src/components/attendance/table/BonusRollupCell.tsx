import type { BonusRollupDisplay } from './formatBonusRollup'

export function BonusRollupCell({ rollup }: { rollup: BonusRollupDisplay }) {
  if (rollup.details.length === 0) {
    return <span title={rollup.title}>{rollup.summary}</span>
  }

  return (
    <div title={rollup.title} className="flex max-w-full flex-col items-center gap-0.5 py-1 leading-tight">
      {rollup.details.map((item) => (
        <span
          key={item.value}
          className="max-w-full truncate rounded bg-(--color-primary-soft) px-1.5 py-0.5 text-[11px] font-medium text-(--color-primary)"
        >
          {item.count} {item.label}
        </span>
      ))}
    </div>
  )
}
