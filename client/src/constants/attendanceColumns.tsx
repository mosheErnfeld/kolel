import type { ColDef } from 'ag-grid-community'
import { Plus, Check } from 'lucide-react'
import type { AttendanceRow } from '../types/attendance.type'
import type { BonusAvailable, ReportBonusPayload, RemoveBonusPayload } from '../types/bonus.type'
import { formatDuration, formatDurationShort } from '../utils/time'
import { BoolIcon } from '../components/ui/BoolIcon'
import { OnesStatusBadge } from '../components/attendance/table/OnesStatusBadge'
import { BooleanBonusCell } from '../components/attendance/table/BooleanBonusCell'
import { SelectBonusCell } from '../components/attendance/table/SelectBonusCell'
import { formatFullName } from '../utils/name'

type BuildColumnsArgs = {
  availableBonuses: BonusAvailable[]
  date: string
  sederId: number
  onAddPair: (row: AttendanceRow) => void
  onOpenDetail: (row: AttendanceRow) => void
  onReportBonus: (payload: ReportBonusPayload) => void
  onRemoveBonus: (payload: RemoveBonusPayload) => void
}

export function buildAttendanceColumns({
  availableBonuses,
  date,
  sederId,
  onAddPair,
  onOpenDetail,
  onReportBonus,
  onRemoveBonus,
}: BuildColumnsArgs): ColDef<AttendanceRow>[] {
  return [
    {
      headerName: 'שם',
      minWidth: 160,
      valueGetter: (p) => formatFullName(p.data),
    },
    {
      headerName: 'סטטוס',
      width: 110,
      minWidth: 110,
      cellRenderer: (p: { data?: AttendanceRow }) =>
        p.data ? <OnesStatusBadge status={p.data.status} ones={p.data.ones} /> : null,
      sortable: false,
      filter: false,
    },
    {
      headerName: 'בזמן?',
      width: 90,
      minWidth: 90,
      cellRenderer: (p: { data?: AttendanceRow }) =>
        p.data ? <BoolIcon value={p.data.arrived_on_time} /> : null,
      sortable: false,
      filter: false,
    },
    {
      headerName: 'עד הסוף?',
      width: 100,
      minWidth: 100,
      cellRenderer: (p: { data?: AttendanceRow }) =>
        p.data ? <BoolIcon value={p.data.stayed_to_end} /> : null,
      sortable: false,
      filter: false,
    },
    {
      headerName: 'משך',
      width: 130,
      minWidth: 130,
      valueGetter: (p) => p.data?.total_seconds,
      valueFormatter: (p) => formatDurationShort(p.value),
      tooltipValueGetter: (p) => formatDuration(p.value as number | null),
    },
    ...availableBonuses.map<ColDef<AttendanceRow>>((b) => {
      const isSelect = b.value_type === 'select'
      return {
        headerName: b.name,
        width: isSelect ? 140 : 90,
        minWidth: isSelect ? 140 : 90,
        sortable: false,
        filter: false,
        cellRenderer: (p: { data?: AttendanceRow }) => {
          if (!p.data) return null
          const reported = p.data.bonuses.reported.find((r) => r.bonus_code === b.code)
          const Cell = isSelect ? SelectBonusCell : BooleanBonusCell
          return (
            <Cell
              row={p.data}
              bonus={b}
              reported={reported}
              sederId={sederId}
              date={date}
              onReport={onReportBonus}
              onRemove={onRemoveBonus}
            />
          )
        },
      }
    }),
    {
      headerName: '',
      width: 120,
      minWidth: 120,
      maxWidth: 120,
      pinned: 'left',
      lockPinned: true,
      suppressMovable: true,
      sortable: false,
      filter: false,
      flex: 0,
      cellRenderer: (p: { data?: AttendanceRow }) => {
        if (!p.data) return null
        const row = p.data
        const hasOnes = (row.ones?.periods?.length ?? 0) > 0
        return (
          <div className="flex items-center justify-center gap-1">
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation()
                onOpenDetail(row)
              }}
              className={`inline-flex h-7 items-center rounded-full px-2 text-xs font-medium transition ${
                hasOnes
                  ? 'gap-1 bg-sky-100 text-sky-800 hover:bg-sky-200'
                  : 'border border-(--color-border) text-(--color-text-secondary) hover:border-(--color-primary) hover:text-(--color-primary)'
              }`}
              aria-label={hasOnes ? 'יש אונסים — לחץ לניהול' : 'הוסף אונס'}
              title={hasOnes ? 'יש אונסים — לחץ לניהול' : 'הוסף אונס'}
            >
              {hasOnes && <Check size={12} strokeWidth={2.5} />}
              אונס
            </button>
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation()
                onAddPair(row)
              }}
              className="grid h-8 w-8 place-items-center rounded text-(--color-text-muted) transition hover:bg-(--color-primary-soft) hover:text-(--color-primary)"
              aria-label="הוסף כניסה/יציאה"
              title="הוסף כניסה/יציאה"
            >
              <Plus size={16} strokeWidth={2} />
            </button>
          </div>
        )
      },
    },
  ]
}
