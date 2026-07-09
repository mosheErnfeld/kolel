import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { RowClassParams, RowClickedEvent } from 'ag-grid-community'
import type { AgGridReact } from 'ag-grid-react'
import { DataTable } from '../ag-grid-table/DataTable'
import type { AttendanceRow } from '../../types/attendance.type'
import type { BonusAvailable, ReportBonusPayload, RemoveBonusPayload } from '../../types/bonus.type'
import { buildAttendanceColumns } from '../../constants/attendanceColumns'
import { getAttendanceRowClass } from '../../utils/attendanceRowStyle'
import { useAgGridScrollToRow } from '../../hooks/useAgGridScrollToRow'

type AttendanceTableProps = {
  data: AttendanceRow[]
  availableBonuses: BonusAvailable[]
  date: string
  sederId: number
  onAddPair: (row: AttendanceRow) => void
  onRowClick?: (row: AttendanceRow) => void
  onReportBonus: (payload: ReportBonusPayload) => void
  onRemoveBonus: (payload: RemoveBonusPayload) => void
  /** avreich_id לפוקוס (scroll + טבעת מתמשכת) — בעקבות click-through מהטאב השבועי. */
  focusAvreichId?: number | null
  /** נקרא בקליק על שורה כדי שה-parent יאפס את ה-pending focus (היעלמות הטבעת). */
  onFocusConsumed?: () => void
}

export function AttendanceTable({
  data,
  availableBonuses,
  date,
  sederId,
  onAddPair,
  onRowClick,
  onReportBonus,
  onRemoveBonus,
  focusAvreichId,
  onFocusConsumed,
}: AttendanceTableProps) {
  const gridRef = useRef<AgGridReact<AttendanceRow>>(null)
  // ה-API של AG Grid זמין רק אחרי `onGridReady`. בלי לגייט על זה,
  // `useAgGridScrollToRow` עלול לרוץ לפני הזמן ולפספס את השורה.
  const [gridReady, setGridReady] = useState(false)

  const handleRowClicked = useCallback(
    (event: RowClickedEvent<AttendanceRow>) => {
      // כל קליק על שורה (לא משנה אם פותח מודאל או לא) מנקה את ה-highlight של ה-pendingFocus,
      // כי המשתמש "אישר שראה" את האברך וביצע פעולה מודעת.
      onFocusConsumed?.()
      if (!onRowClick || !event.data) return
      const target = event.event?.target as HTMLElement | undefined
      if (target?.closest('button, input, select, a, label, [role="button"]')) return
      onRowClick(event.data)
    },
    [onRowClick, onFocusConsumed],
  )

  const columnDefs = useMemo(
    () =>
      buildAttendanceColumns({
        availableBonuses,
        date,
        sederId,
        onAddPair,
        onOpenDetail: (row) => onRowClick?.(row),
        onReportBonus,
        onRemoveBonus,
      }),
    [availableBonuses, date, sederId, onAddPair, onRowClick, onReportBonus, onRemoveBonus],
  )

  const rowClass = useCallback(
    (params: RowClassParams<AttendanceRow>) => {
      if (!params.data) return undefined
      const base = getAttendanceRowClass(params.data)
      const isFocused = focusAvreichId != null && params.data.avreich_id === focusAvreichId
      const focused = isFocused ? 'row-focused-from-nav' : ''
      return [base, focused].filter(Boolean).join(' ')
    },
    [focusAvreichId],
  )

  useAgGridScrollToRow({
    gridRef,
    targetRowId: focusAvreichId != null ? `${focusAvreichId}` : null,
    enabled: gridReady && data.length > 0,
  })

  // AG Grid לא מריץ מחדש את `getRowClass` על node קיים (getRowId יציב => immutable),
  // לכן כל שינוי שמשפיע על צבע/טבעת מחייב redraw מפורש:
  //  - `data`: עדכון נתונים (החלפת יום/סדר, placeholder->נתונים אמיתיים, recolor אחרי מוטציה).
  //  - `focusAvreichId`: הופעת/היעלמות הטבעת ב-click-through (גם באותו יום, ללא שינוי data).
  // מדלגים על המאונט הראשון: ה-getRowClass כבר רץ טרי ביצירת הטבלה. אין flash => redraw בטוח.
  const isFirstRender = useRef(true)
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false
      return
    }
    gridRef.current?.api?.redrawRows()
  }, [data, focusAvreichId])

  return (
    <DataTable<AttendanceRow>
      rowData={data}
      columnDefs={columnDefs}
      showRowNumbers
      pagination={false}
      fillParent
      onRowClicked={handleRowClicked}
      getRowClass={rowClass}
      getRowId={(p) => `${p.data.avreich_id}`}
      gridRef={gridRef}
      onGridReady={() => setGridReady(true)}
    />
  )
}
