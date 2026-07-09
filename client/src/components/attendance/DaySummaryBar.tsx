import { AlertTriangle, Check, X } from 'lucide-react'
import type { SummaryBucket } from '../../constants/attendanceStatus'
import { SUMMARY_BUCKET_META } from '../../constants/attendanceStatus'
import type { DaySummary } from '../../utils/attendanceHelpers'
import { StatChip } from '../ui/StatChip'

const BUCKETS: SummaryBucket[] = ['present', 'ones', 'absent']

type DaySummaryBarProps = {
  summary: DaySummary
  isFiltered: boolean
  onToggleFilter: () => void
}

export function DaySummaryBar({ summary, isFiltered, onToggleFilter }: DaySummaryBarProps) {
  return (
    <div
      role="status"
      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-(--color-border) bg-(--color-bg-surface) px-4 py-2"
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        {BUCKETS.map((bucket) => (
          <StatChip
            key={bucket}
            tone={SUMMARY_BUCKET_META[bucket].tone}
            label={SUMMARY_BUCKET_META[bucket].label}
            count={summary[bucket]}
          />
        ))}
      </div>

      {summary.needsHandling > 0 ? (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleFilter}
            aria-pressed={isFiltered}
            className={[
              'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition',
              isFiltered
                ? 'bg-(--color-warning-text) text-white'
                : 'bg-(--color-warning-bg) text-(--color-warning-text) hover:brightness-95',
            ].join(' ')}
          >
            <AlertTriangle className="size-4" />
            {summary.needsHandling} דורש טיפול
          </button>
          {isFiltered && (
            <button
              type="button"
              onClick={onToggleFilter}
              className="inline-flex items-center gap-1 rounded-lg border border-(--color-border) px-2 py-1 text-xs text-(--color-text-secondary) transition hover:bg-(--color-bg-app)"
            >
              <X className="size-3.5" />
              מציג: דורש טיפול בלבד
            </button>
          )}
        </div>
      ) : (
        <span className="inline-flex items-center gap-1.5 text-sm text-(--color-success-text)">
          <Check className="size-4" />
          הכל תקין
        </span>
      )}
    </div>
  )
}
