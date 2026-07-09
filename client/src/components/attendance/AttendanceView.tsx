import type { UseQueryResult } from '@tanstack/react-query'
import type { AttendanceRow } from '../../types/attendance.type'
import type { ReportBonusPayload, RemoveBonusPayload } from '../../types/bonus.type'
import { useAttendanceDayView } from '../../hooks/useAttendanceDayView'
import { TableSkeleton } from '../ui/TableSkeleton'
import { LoadingOverlay } from '../ui/LoadingOverlay'
import { AttendanceTable } from './AttendanceTable'
import { DaySummaryBar } from './DaySummaryBar'

type AttendanceViewProps = {
  date: string
  selectedSederId: number | null
  attendanceQuery: UseQueryResult<AttendanceRow[]>
  onAddPair: (row: AttendanceRow) => void
  onRowClick?: (row: AttendanceRow) => void
  onReportBonus: (payload: ReportBonusPayload) => void
  onRemoveBonus: (payload: RemoveBonusPayload) => void
  focusAvreichId?: number | null
  onFocusConsumed?: () => void
}

export function AttendanceView({
  date,
  selectedSederId,
  attendanceQuery,
  onAddPair,
  onRowClick,
  onReportBonus,
  onRemoveBonus,
  focusAvreichId,
  onFocusConsumed,
}: AttendanceViewProps) {
  const rows = attendanceQuery.data ?? []
  const { summary, visibleData, showOnlyNeedsHandling, toggleNeedsHandlingFilter } =
    useAttendanceDayView(rows, { selectedSederId, date, focusAvreichId })

  const showZeroResults = showOnlyNeedsHandling && visibleData.length === 0

  if (!selectedSederId) {
    return (
      <p className="text-sm text-(--color-text-muted)">יש לבחור סדר כדי לצפות בנוכחות.</p>
    )
  }

  if (attendanceQuery.isLoading) {
    return <TableSkeleton rowCount={10} columnCount={8} ariaLabel="טוען נוכחות..." />
  }

  if (attendanceQuery.isError) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        שגיאה בטעינת נתוני נוכחות
      </div>
    )
  }

  // rows.length===0 עובר דרך ה-LoadingOverlay (ולא return מוקדם) כדי שגם מעבר
  // מסדר/תאריך ריק לסדר עם נתונים (או להפך) יעומעם וייחסם כראוי בזמן המעבר,
  // במקום להציג "אין אברכים משויכים" הישן תחת ההקשר החדש בלי אינדיקציית טעינה.
  return (
    <LoadingOverlay active={attendanceQuery.isPlaceholderData}>
      {rows.length === 0 ? (
        <div className="rounded-xl border border-dashed border-(--color-border) bg-(--color-bg-app) p-10 text-center">
          <p className="text-(--color-text-secondary)">אין אברכים משויכים לסדר הזה.</p>
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col gap-2">
          <DaySummaryBar
            summary={summary}
            isFiltered={showOnlyNeedsHandling}
            onToggleFilter={toggleNeedsHandlingFilter}
          />
          <div className="min-h-0 flex-1 overflow-hidden">
            {showZeroResults ? (
              <div className="grid h-full place-items-center rounded-xl border border-dashed border-(--color-border) bg-(--color-bg-app) p-10 text-center">
                <div className="flex flex-col items-center gap-3">
                  <p className="text-(--color-text-secondary)">אין שורות הדורשות טיפול - הכל מטופל.</p>
                  <button
                    type="button"
                    onClick={toggleNeedsHandlingFilter}
                    className="rounded-lg border border-(--color-border) bg-(--color-bg-surface) px-4 py-2 text-sm font-medium text-(--color-text-secondary) transition hover:bg-(--color-primary-soft)"
                  >
                    הצג הכל
                  </button>
                </div>
              </div>
            ) : (
              <AttendanceTable
                data={visibleData}
                availableBonuses={rows[0]?.bonuses?.available ?? []}
                onAddPair={onAddPair}
                onRowClick={onRowClick}
                date={date}
                sederId={selectedSederId}
                onReportBonus={onReportBonus}
                onRemoveBonus={onRemoveBonus}
                focusAvreichId={focusAvreichId}
                onFocusConsumed={onFocusConsumed}
              />
            )}
          </div>
        </div>
      )}
    </LoadingOverlay>
  )
}
