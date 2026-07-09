import { Download } from 'lucide-react'

type AttendanceTopBarProps = {
  onExport?: () => void
}

export function AttendanceTopBar({ onExport }: AttendanceTopBarProps) {
  return (
    <div className="flex items-center justify-between gap-4">
      <h2 className="text-xl font-semibold text-(--color-text-primary)">נוכחות</h2>

      <button
        type="button"
        onClick={onExport}
        className="inline-flex items-center gap-2 rounded-lg border border-(--color-border) bg-(--color-bg-surface) px-4 py-2 text-sm font-medium text-(--color-text-secondary) transition hover:border-(--color-primary) hover:bg-(--color-primary-soft) hover:text-(--color-primary)"
      >
        <Download className="h-4 w-4" />
        <span>ייצוא לאקסל</span>
      </button>
    </div>
  )
}
