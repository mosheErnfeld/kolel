import type { UseQueryResult } from '@tanstack/react-query'
import { ChevronsUpDown, ChevronsDownUp } from 'lucide-react'
import type { AttendanceSummaryResponse } from '../../types/attendance.type'
import type { ReportBonusPayload, RemoveBonusPayload } from '../../types/bonus.type'
import { ErrorPanel } from '../ui/ErrorPanel'
import { TableSkeleton } from '../ui/TableSkeleton'
import { LoadingOverlay } from '../ui/LoadingOverlay'
import { WeeklyMatrix } from './WeeklyMatrix'

type AttendanceWeeklyViewProps = {
  sederId: number | null
  summaryQuery: UseQueryResult<AttendanceSummaryResponse>
  weekDates: string[]
  isExpanded: (avreichId: number) => boolean
  expandAll: boolean
  onToggleExpand: (avreichId: number) => void
  onToggleExpandAll: () => void
  onFocusDaily: (avreichId: number, date: string) => void
  onReportBonus: (payload: ReportBonusPayload) => void
  onRemoveBonus: (payload: RemoveBonusPayload) => void
}

export function AttendanceWeeklyView({
  sederId,
  summaryQuery,
  weekDates,
  isExpanded,
  expandAll,
  onToggleExpand,
  onToggleExpandAll,
  onFocusDaily,
  onReportBonus,
  onRemoveBonus,
}: AttendanceWeeklyViewProps) {
  if (!sederId) {
    return (
      <p className="text-sm text-(--color-text-muted)">יש לבחור סדר כדי לצפות בנוכחות שבועית.</p>
    )
  }

  if (summaryQuery.isLoading) {
    return <TableSkeleton rowCount={8} columnCount={9} ariaLabel="טוען נוכחות שבועית..." />
  }

  if (summaryQuery.isError) {
    return <ErrorPanel message="שגיאה בטעינת נתוני הנוכחות השבועית." variant="compact" />
  }

  const data = summaryQuery.data

  // בדיקת ה-emptiness נשארת בתוך תנאי ה-JSX (ולא ב-return מוקדם) כדי ש-TS
  // ינתח (narrow) את data כ-AttendanceSummaryResponse בענף ה-else, וגם כדי
  // שגם מעבר מסדר ריק לסדר עם נתונים (או להפך) יעומעם וייחסם כראוי בזמן
  // המעבר, במקום להציג "אין אברכים משויכים" הישן תחת ההקשר החדש בלי
  // אינדיקציית טעינה.
  return (
    <LoadingOverlay active={summaryQuery.isPlaceholderData}>
      {!data || data.avreichim.length === 0 ? (
        <div className="rounded-xl border border-dashed border-(--color-border) bg-(--color-bg-app) p-10 text-center">
          <p className="text-(--color-text-secondary)">אין אברכים משויכים לסדר הזה.</p>
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col gap-2">
          {data.bonuses_catalog.daily.length > 0 && (
            <div className="flex items-center justify-end">
              <button
                type="button"
                onClick={onToggleExpandAll}
                className="inline-flex items-center gap-1.5 rounded-lg border border-(--color-border) bg-(--color-bg-surface) px-3 h-8 text-xs font-medium text-(--color-text-secondary) transition hover:bg-(--color-primary-soft) hover:text-(--color-primary)"
                aria-pressed={expandAll}
              >
                {expandAll ? (
                  <>
                    <ChevronsDownUp size={14} strokeWidth={2} />
                    סגור הכל
                  </>
                ) : (
                  <>
                    <ChevronsUpDown size={14} strokeWidth={2} />
                    פתח הכל
                  </>
                )}
              </button>
            </div>
          )}

          <div className="flex min-h-0 flex-1 flex-col">
            <WeeklyMatrix
              avreichim={data.avreichim}
              dates={weekDates}
              bonusesCatalog={data.bonuses_catalog}
              sederId={sederId}
              isExpanded={isExpanded}
              onToggleExpand={onToggleExpand}
              onFocusDaily={onFocusDaily}
              onReportBonus={onReportBonus}
              onRemoveBonus={onRemoveBonus}
            />
          </div>
        </div>
      )}
    </LoadingOverlay>
  )
}
