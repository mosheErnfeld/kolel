import type { ColDef } from 'ag-grid-community'
import type { AttendanceAvreichSummary, BonusesCatalog } from '../types/attendance.type'
import type { ReportBonusPayload, RemoveBonusPayload } from '../types/bonus.type'
import { BonusInputCell } from '../components/attendance/table/BonusInputCell'
import { BonusRollupCell } from '../components/attendance/table/BonusRollupCell'
import { formatBonusRollup } from '../components/attendance/table/formatBonusRollup'
import { formatFullName } from '../utils/name'

type BuildMonthlyColumnsArgs = {
  bonusesCatalog: BonusesCatalog
  sederId: number
  reportDate: string
  onReportBonus: (payload: ReportBonusPayload) => void
  onRemoveBonus: (payload: RemoveBonusPayload) => void
}

function getDailyReports(avreich: AttendanceAvreichSummary) {
  return Object.values(avreich.daily_bonus_reports).flat()
}

function getAutoExitDates(avreich: AttendanceAvreichSummary) {
  return avreich.totals.auto_exit_dates.length
    ? avreich.totals.auto_exit_dates
    : avreich.days.filter((day) => day.auto_exit).map((day) => day.date)
}

function formatDatesTitle(dates: string[]) {
  if (dates.length === 0) return ''
  return dates.join(', ')
}

function buildExceptionsTitle(avreich: AttendanceAvreichSummary) {
  const { exceptions_to_handle, exceptions_pending, exceptions_missing_form } = avreich.totals
  if (exceptions_to_handle === 0) return ''
  const parts = [`אונסים לטיפול: ${exceptions_to_handle}`]
  if (exceptions_pending > 0) parts.push(`ממתינים לאישור: ${exceptions_pending}`)
  if (exceptions_missing_form > 0) parts.push(`טופס חסר: ${exceptions_missing_form}`)
  return parts.join('\n')
}

export function buildMonthlyColumns({
  bonusesCatalog,
  sederId,
  reportDate,
  onReportBonus,
  onRemoveBonus,
}: BuildMonthlyColumnsArgs): ColDef<AttendanceAvreichSummary>[] {
  const baseColumns: ColDef<AttendanceAvreichSummary>[] = [
    {
      headerName: 'שם',
      minWidth: 180,
      width: 200,
      flex: 0,
      pinned: 'right',
      valueGetter: (p) => formatFullName(p.data),
    },
    {
      headerName: 'נוכח',
      minWidth: 100,
      flex: 1,
      valueGetter: (p) => p.data?.totals.present ?? 0,
    },
    {
      headerName: 'חלקי',
      minWidth: 100,
      flex: 1,
      valueGetter: (p) => p.data?.totals.partial ?? 0,
    },
    {
      headerName: 'חסר',
      minWidth: 100,
      flex: 1,
      valueGetter: (p) => p.data?.totals.absent ?? 0,
    },
    {
      headerName: 'אונס ר׳',
      minWidth: 110,
      flex: 1,
      valueGetter: (p) => p.data?.totals.ones_regular ?? 0,
    },
    {
      headerName: 'אונס ח׳',
      minWidth: 110,
      flex: 1,
      valueGetter: (p) => p.data?.totals.ones_partial ?? 0,
    },
    {
      headerName: 'סה״כ ימים',
      minWidth: 110,
      flex: 1,
      sortable: false,
      filter: false,
      valueGetter: (p) => p.data?.totals.total ?? 0,
    },
    {
      headerName: 'יציאה אוטומטית',
      minWidth: 130,
      flex: 1,
      sortable: false,
      filter: false,
      cellStyle: { display: 'flex', alignItems: 'center', justifyContent: 'center' },
      cellRenderer: (p: { data?: AttendanceAvreichSummary }) => {
        if (!p.data) return null
        const count = p.data.totals.auto_exit_days
        if (count === 0) return <span className="text-(--color-text-muted)">0</span>

        const dates = getAutoExitDates(p.data)
        return (
          <span
            className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800"
            title={`יציאות אוטומטיות: ${formatDatesTitle(dates)}`}
          >
            {count}
          </span>
        )
      },
    },
    {
      headerName: 'אונסים לטיפול',
      minWidth: 160,
      flex: 1,
      sortable: false,
      filter: false,
      cellStyle: { display: 'flex', alignItems: 'center', justifyContent: 'center' },
      cellRenderer: (p: { data?: AttendanceAvreichSummary }) => {
        if (!p.data) return null
        const { exceptions_to_handle, exceptions_pending, exceptions_missing_form } = p.data.totals
        if (exceptions_to_handle === 0) {
          return <span className="text-(--color-text-muted)">0</span>
        }
        return (
          <div className="flex items-center gap-1.5" title={buildExceptionsTitle(p.data)}>
            {exceptions_pending > 0 && (
              <span className="rounded bg-red-100 px-1.5 py-0.5 text-[11px] font-medium text-red-700">
                {exceptions_pending} ממתין
              </span>
            )}
            {exceptions_missing_form > 0 && (
              <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-medium text-amber-800">
                {exceptions_missing_form} טופס
              </span>
            )}
          </div>
        )
      },
    },
  ]

  const dailyColumns: ColDef<AttendanceAvreichSummary>[] = bonusesCatalog.daily.map((bonus) => ({
    headerName: bonus.name,
    headerTooltip: `${bonus.name} (יומי)`,
    minWidth: 110,
    width: 130,
    flex: 0,
    sortable: false,
    filter: false,
    cellStyle: { display: 'flex', alignItems: 'center', justifyContent: 'center' },
    cellRenderer: (p: { data?: AttendanceAvreichSummary }) => {
      if (!p.data) return null
      const rollup = formatBonusRollup(bonus, getDailyReports(p.data))
      return <BonusRollupCell rollup={rollup} />
    },
  }))

  const weeklyColumns: ColDef<AttendanceAvreichSummary>[] = bonusesCatalog.weekly.map((bonus) => ({
    headerName: bonus.name,
    headerTooltip: `${bonus.name} (שבועי)`,
    minWidth: 110,
    width: 130,
    flex: 0,
    sortable: false,
    filter: false,
    cellStyle: { display: 'flex', alignItems: 'center', justifyContent: 'center' },
    cellRenderer: (p: { data?: AttendanceAvreichSummary }) => {
      if (!p.data) return null
      const rollup = formatBonusRollup(bonus, p.data.weekly_bonus_reports)
      return <BonusRollupCell rollup={rollup} />
    },
  }))

  const monthlyColumns: ColDef<AttendanceAvreichSummary>[] = bonusesCatalog.monthly.map((bonus) => ({
    headerName: bonus.name,
    headerTooltip: `${bonus.name} (חודשי)`,
    minWidth: bonus.value_type === 'select' ? 140 : 110,
    width: bonus.value_type === 'select' ? 150 : 120,
    flex: 0,
    pinned: 'left',
    sortable: false,
    filter: false,
    cellStyle: { display: 'flex', alignItems: 'center', justifyContent: 'center' },
    cellRenderer: (p: { data?: AttendanceAvreichSummary }) => {
      if (!p.data) return null
      const report = p.data.monthly_bonus_reports.find((r) => r.bonus_code === bonus.code)
      return (
        <BonusInputCell
          bonus={bonus}
          report={report}
          avreichId={p.data.avreich_id}
          sederId={sederId}
          date={reportDate}
          onReport={onReportBonus}
          onRemove={onRemoveBonus}
        />
      )
    },
  }))

  return [...baseColumns, ...dailyColumns, ...weeklyColumns, ...monthlyColumns]
}
