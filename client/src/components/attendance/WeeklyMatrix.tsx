import { useMemo } from 'react'
import type { RowClassParams } from 'ag-grid-community'
import type {
  AttendanceAvreichSummary,
  AttendanceDaySummary,
  BonusesCatalog,
} from '../../types/attendance.type'
import type {
  BonusAvailable,
  BonusReported,
  ReportBonusPayload,
  RemoveBonusPayload,
} from '../../types/bonus.type'
import { DataTable } from '../ag-grid-table/DataTable'
import { buildWeeklyColumns } from '../../constants/weeklyAttendanceColumns'
import { getReportDateForWeekly } from '../../utils/time'

/**
 * שורה ב-AG Grid של הטבלה השבועית.
 *
 * `kind='status'` — השורה הראשית של אברך: סטטוס הנוכחות, השם + chevron בעמודה הראשונה.
 * `kind='bonus'` — שורה משנית של אברך כשהוא מורחב: ערך בונוס יומי פר יום, שם הבונוס בעמודה הראשונה.
 *
 * שתי המחלקות חולקות `avreichId` + `groupIndex` כדי לאפשר רקע מתחלף פר בלוק אברך.
 */
export type WeeklyStatusRow = {
  kind: 'status'
  rowKey: string
  avreichId: number
  firstName: string
  lastName: string
  groupIndex: number
  isExpanded: boolean
  isFirstInGroup: true
  isLastInGroup: boolean
  /** האברך הוסר לחלוטין — אין לו תקופת שיוך פעילה. שורה תוצג באפור. */
  isRemoved: boolean
  /** מפת תאריך→summary של היום, ל-cell renderer של עמודות הימים. */
  daysByDate: Record<string, AttendanceDaySummary | undefined>
  weeklyBonusReports: BonusReported[]
}

export type WeeklyBonusRow = {
  kind: 'bonus'
  rowKey: string
  avreichId: number
  firstName: string
  lastName: string
  groupIndex: number
  isFirstInGroup: false
  isLastInGroup: boolean
  isRemoved: boolean
  bonus: BonusAvailable
  /** מפת תאריך→דיווח של הבונוס היומי הזה לאברך הזה. */
  reportsByDate: Record<string, BonusReported | undefined>
}

export type WeeklyRow = WeeklyStatusRow | WeeklyBonusRow

type WeeklyMatrixProps = {
  avreichim: AttendanceAvreichSummary[]
  dates: string[]
  bonusesCatalog: BonusesCatalog
  sederId: number
  isExpanded: (avreichId: number) => boolean
  onToggleExpand: (avreichId: number) => void
  onFocusDaily: (avreichId: number, date: string) => void
  onReportBonus: (payload: ReportBonusPayload) => void
  onRemoveBonus: (payload: RemoveBonusPayload) => void
}

/**
 * משטח את רשימת האברכים לרשימת שורות AG Grid:
 * - שורת status לכל אברך (תמיד).
 * - שורות bonus לכל בונוס יומי בקטלוג, רק אם האברך מורחב.
 *
 * הסדר נשמר: השורות של אברך תמיד באות יחד כבלוק, לפי `display_order` של הבונוסים.
 */
function flattenAvreichimToRows(
  avreichim: AttendanceAvreichSummary[],
  dailyCatalog: BonusAvailable[],
  isExpanded: (avreichId: number) => boolean,
): WeeklyRow[] {
  const rows: WeeklyRow[] = []
  const sortedDaily = [...dailyCatalog].sort((a, b) => a.display_order - b.display_order)

  avreichim.forEach((av, groupIndex) => {
    const expanded = isExpanded(av.avreich_id)
    const bonusesInBlock = expanded ? sortedDaily : []
    const isRemoved =
      av.assignment_periods.length > 0 &&
      av.assignment_periods.every((p) => p.valid_to !== null)

    const daysByDate: Record<string, AttendanceDaySummary | undefined> = {}
    for (const day of av.days) daysByDate[day.date] = day

    rows.push({
      kind: 'status',
      rowKey: `s-${av.avreich_id}`,
      avreichId: av.avreich_id,
      firstName: av.first_name,
      lastName: av.last_name,
      groupIndex,
      isExpanded: expanded,
      isFirstInGroup: true,
      isLastInGroup: bonusesInBlock.length === 0,
      isRemoved,
      daysByDate,
      weeklyBonusReports: av.weekly_bonus_reports,
    })

    bonusesInBlock.forEach((bonus, bonusIdx) => {
      const reportsByDate: Record<string, BonusReported | undefined> = {}
      for (const [date, list] of Object.entries(av.daily_bonus_reports)) {
        reportsByDate[date] = list.find((r) => r.bonus_code === bonus.code)
      }
      rows.push({
        kind: 'bonus',
        rowKey: `b-${av.avreich_id}-${bonus.code}`,
        avreichId: av.avreich_id,
        firstName: av.first_name,
        lastName: av.last_name,
        groupIndex,
        isFirstInGroup: false,
        isLastInGroup: bonusIdx === bonusesInBlock.length - 1,
        isRemoved,
        bonus,
        reportsByDate,
      })
    })
  })

  return rows
}

export function WeeklyMatrix({
  avreichim,
  dates,
  bonusesCatalog,
  sederId,
  isExpanded,
  onToggleExpand,
  onFocusDaily,
  onReportBonus,
  onRemoveBonus,
}: WeeklyMatrixProps) {
  const rowData = useMemo(
    () => flattenAvreichimToRows(avreichim, bonusesCatalog.daily, isExpanded),
    [avreichim, bonusesCatalog.daily, isExpanded],
  )

  const weeklyReportDate = useMemo(() => getReportDateForWeekly(dates), [dates])

  const columnDefs = useMemo(
    () =>
      buildWeeklyColumns({
        dates,
        weeklyBonuses: bonusesCatalog.weekly,
        sederId,
        weeklyReportDate,
        onToggleExpand,
        onFocusDaily,
        onReportBonus,
        onRemoveBonus,
      }),
    [
      dates,
      bonusesCatalog.weekly,
      sederId,
      weeklyReportDate,
      onToggleExpand,
      onFocusDaily,
      onReportBonus,
      onRemoveBonus,
    ],
  )

  const getRowClass = (params: RowClassParams<WeeklyRow>): string | undefined => {
    if (!params.data) return undefined
    const classes: string[] = []
    // מחלקות גנריות (DataTable.css) — שימושיות לכל טבלה עם שורות מקובצות
    classes.push(params.data.groupIndex % 2 === 0 ? 'row-group-even' : 'row-group-odd')
    if (params.data.kind === 'bonus') classes.push('row-group-detail')
    if (params.data.isLastInGroup) classes.push('row-group-end')
    if (params.data.isRemoved) classes.push('row-assignment-closed')
    return classes.join(' ')
  }

  return (
    <DataTable<WeeklyRow>
      rowData={rowData}
      columnDefs={columnDefs}
      pagination={false}
      showRowNumbers={false}
      fillParent
      getRowClass={getRowClass}
      getRowId={(p) => p.data.rowKey}
    />
  )
}
