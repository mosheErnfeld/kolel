import { useMemo } from 'react'
import type { RowClassParams } from 'ag-grid-community'
import type { AttendanceAvreichSummary, BonusesCatalog } from '../../types/attendance.type'
import type { ReportBonusPayload, RemoveBonusPayload } from '../../types/bonus.type'
import { buildMonthlyColumns } from '../../constants/monthlyAttendanceColumns'
import { DataTable } from '../ag-grid-table/DataTable'
import './MonthlyTable.css'

type MonthlyTableProps = {
  avreichim: AttendanceAvreichSummary[]
  bonusesCatalog: BonusesCatalog
  sederId: number
  reportDate: string
  onReportBonus: (payload: ReportBonusPayload) => void
  onRemoveBonus: (payload: RemoveBonusPayload) => void
}

export function MonthlyTable({
  avreichim,
  bonusesCatalog,
  sederId,
  reportDate,
  onReportBonus,
  onRemoveBonus,
}: MonthlyTableProps) {
  const columnDefs = useMemo(
    () =>
      buildMonthlyColumns({
        bonusesCatalog,
        sederId,
        reportDate,
        onReportBonus,
        onRemoveBonus,
      }),
    [bonusesCatalog, sederId, reportDate, onReportBonus, onRemoveBonus],
  )

  const getRowClass = (
    params: RowClassParams<AttendanceAvreichSummary>,
  ): string | undefined => {
    const periods = params.data?.assignment_periods
    if (!periods || periods.length === 0) return undefined
    return periods.every((p) => p.valid_to !== null) ? 'row-assignment-closed' : undefined
  }

  return (
    <div className="monthly-table-wrapper">
      <DataTable<AttendanceAvreichSummary>
        rowData={avreichim}
        columnDefs={columnDefs}
        pagination={false}
        showRowNumbers={false}
        fillParent
        getRowClass={getRowClass}
        getRowId={(p) => `${p.data.avreich_id}`}
      />
    </div>
  )
}
