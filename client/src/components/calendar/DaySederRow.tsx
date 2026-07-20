import type { SederDisplayRow } from '../../types/calendar.type'
import {
  SEDER_SOURCE_LABEL,
  getSederColor,
} from '../../constants/calendarStatus'
import { formatHM } from '../../utils/time'

type DaySederRowProps = {
  row: SederDisplayRow
}

export function DaySederRow({ row }: DaySederRowProps) {
  const isCanceled = row.source === 'canceled'
  const isOverride =
    row.source === 'override' || row.source === 'off_pattern'

  let dotClass = `inline-block h-2.5 w-2.5 rounded-full ${getSederColor(row.colorIndex)}`
  if (isCanceled) dotClass += ' opacity-30'
  if (isOverride) dotClass += ' ring-2 ring-offset-1 ring-(--color-primary)'

  let nameClass = 'text-sm text-(--color-text-primary)'
  if (!row.operates) nameClass = 'text-sm text-(--color-text-muted)'
  if (isCanceled) nameClass += ' line-through'

  return (
    <li className="flex items-center gap-2">
      <span className={dotClass} aria-hidden />
      <span className={`min-w-0 flex-1 truncate ${nameClass}`}>{row.name}</span>
      {row.operates && row.start_time && row.end_time && (
        <span className="shrink-0 text-xs tabular-nums text-(--color-text-secondary)">
          {formatHM(row.start_time)}-{formatHM(row.end_time)}
        </span>
      )}
      <span className="shrink-0 rounded-full border px-2 py-0.5 text-xs text-(--color-text-secondary)">
        {SEDER_SOURCE_LABEL[row.source]}
      </span>
    </li>
  )
}
