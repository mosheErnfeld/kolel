import type { StatusTone } from '../../constants/attendanceStatus'
import { TONE_STYLES } from '../../constants/attendanceStatus'

type StatChipProps = {
  tone: StatusTone
  label: string
  count: number
}

export function StatChip({ tone, label, count }: StatChipProps) {
  return (
    <span className="inline-flex items-center gap-1.5 text-sm">
      <span className={`size-2 rounded-full ${TONE_STYLES[tone].dot}`} />
      <span className="font-semibold tabular-nums text-(--color-text-primary)">{count}</span>
      <span className="text-(--color-text-secondary)">{label}</span>
    </span>
  )
}
