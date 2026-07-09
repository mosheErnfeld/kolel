import type { UseQueryResult } from '@tanstack/react-query'
import type { AttendanceSummaryResponse } from '../../types/attendance.type'
import type { ReportBonusPayload, RemoveBonusPayload } from '../../types/bonus.type'
import { ErrorPanel } from '../ui/ErrorPanel'
import { TableSkeleton } from '../ui/TableSkeleton'
import { LoadingOverlay } from '../ui/LoadingOverlay'
import { MonthlyTable } from './MonthlyTable'

type AttendanceMonthlyViewProps = {
  sederId: number | null
  summaryQuery: UseQueryResult<AttendanceSummaryResponse>
  reportDate: string
  onReportBonus: (payload: ReportBonusPayload) => void
  onRemoveBonus: (payload: RemoveBonusPayload) => void
}

export function AttendanceMonthlyView({
  sederId,
  summaryQuery,
  reportDate,
  onReportBonus,
  onRemoveBonus,
}: AttendanceMonthlyViewProps) {
  if (!sederId) {
    return (
      <p className="text-sm text-(--color-text-muted)">יש לבחור סדר כדי לצפות בנוכחות חודשית.</p>
    )
  }

  if (summaryQuery.isLoading) {
    return <TableSkeleton rowCount={8} columnCount={9} ariaLabel="טוען נוכחות חודשית..." />
  }

  if (summaryQuery.isError) {
    return <ErrorPanel message="שגיאה בטעינת נתוני הנוכחות החודשית." variant="compact" />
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
        <MonthlyTable
          avreichim={data.avreichim}
          bonusesCatalog={data.bonuses_catalog}
          sederId={sederId}
          reportDate={reportDate}
          onReportBonus={onReportBonus}
          onRemoveBonus={onRemoveBonus}
        />
      )}
    </LoadingOverlay>
  )
}
