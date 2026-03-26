import { useMemo } from 'react'
import type { CSSProperties } from 'react'
import { AgGridReact } from 'ag-grid-react'
import type { ColDef, ICellRendererParams } from 'ag-grid-community'
import { Eye, Pencil, Trash2 } from 'lucide-react'
import 'ag-grid-community/styles/ag-grid.css'
import 'ag-grid-community/styles/ag-theme-alpine.css'
import './DataTable.css'
import { LOCALE_TEXT_DATA_TABLE } from '../../constants/localeTextDataTable'

export type DataTableActions<TRow> = {
  onView?: (data: TRow) => void
  onEdit?: (data: TRow) => void
  onDelete?: (data: TRow) => void
}

type ActionsCellRendererParams<TRow> = ICellRendererParams<TRow> & DataTableActions<TRow>

function ActionsCellRenderer<TRow>({
  data,
  onView,
  onEdit,
  onDelete,
}: ActionsCellRendererParams<TRow>) {
  if (!data) return null

  return (
    <div className="flex items-center justify-center gap-1">
      {onView && (
        <button
          type="button"
          className="grid h-8 w-8 place-items-center rounded text-(--color-text-muted) transition hover:bg-(--color-primary-soft) hover:text-(--color-primary)"
          aria-label="צפייה"
          onClick={(event) => {
            event.stopPropagation()
            onView(data)
          }}
        >
          <Eye size={16} strokeWidth={2} />
        </button>
      )}
      {onEdit && (
        <button
          type="button"
          className="grid h-8 w-8 place-items-center rounded text-(--color-text-muted) transition hover:bg-(--color-primary-soft) hover:text-(--color-primary)"
          aria-label="עריכה"
          onClick={(event) => {
            event.stopPropagation()
            onEdit(data)
          }}
        >
          <Pencil size={16} strokeWidth={2} />
        </button>
      )}
      {onDelete && (
        <button
          type="button"
          className="grid h-8 w-8 place-items-center rounded text-(--color-text-muted) transition hover:bg-(--color-danger-bg) hover:text-(--color-danger-text)"
          aria-label="מחיקה"
          onClick={(event) => {
            event.stopPropagation()
            onDelete(data)
          }}
        >
          <Trash2 size={16} strokeWidth={2} />
        </button>
      )}
    </div>
  )
}

type DataTableProps<TRow> = {
  rowData: TRow[]
  columnDefs: ColDef<TRow>[]
  defaultColDef?: ColDef<TRow>
  height?: number | string
  stickyTopOffset?: number
  pagination?: boolean
  paginationPageSize?: number
  enableRtl?: boolean
  showRowNumbers?: boolean
  actions?: DataTableActions<TRow>
}

export function DataTable<TRow>({
  rowData,
  columnDefs,
  defaultColDef,
  height,
  stickyTopOffset = 0,
  pagination = true,
  paginationPageSize = 20,
  enableRtl = true,
  showRowNumbers = true,
  actions,
}: DataTableProps<TRow>) {
  const mergedDefaultColDef = useMemo<ColDef<TRow>>(
    () => ({
      sortable: true,
      filter: true,
      resizable: true,
      flex: 1,
      minWidth: 120,
      ...defaultColDef,
    }),
    [defaultColDef],
  )

  const rowNumberCol: ColDef<TRow> = useMemo(
    () => ({
      headerName: "מס'",
      width: 60,
      minWidth: 60,
      maxWidth: 60,
      pinned: 'right',
      lockPinned: true,
      suppressMovable: true,
      sortable: false,
      filter: false,
      flex: 0,
      valueGetter: (params) => {
        const page = params.api?.paginationGetCurrentPage() ?? 0
        const pageSize = params.api?.paginationGetPageSize() ?? paginationPageSize
        const rowIndex = params.node?.rowIndex ?? 0
        return page * pageSize + rowIndex + 1
      },
    }),
    [paginationPageSize],
  )

  const hasActions = Boolean(actions?.onView || actions?.onEdit || actions?.onDelete)

  const actionsCol: ColDef<TRow> = useMemo(
    () => ({
      headerName: 'פעולות',
      width: 120,
      minWidth: 120,
      maxWidth: 120,
      pinned: 'left',
      lockPinned: true,
      suppressMovable: true,
      sortable: false,
      filter: false,
      flex: 0,
      cellRenderer: ActionsCellRenderer<TRow>,
      cellRendererParams: {
        onView: actions?.onView,
        onEdit: actions?.onEdit,
        onDelete: actions?.onDelete,
      } satisfies DataTableActions<TRow>,
    }),
    [actions],
  )

  const mergedColumnDefs = useMemo<ColDef<TRow>[]>(() => {
    const withOptionalCols: ColDef<TRow>[] = []
    if (showRowNumbers) withOptionalCols.push(rowNumberCol)
    withOptionalCols.push(...columnDefs)
    if (hasActions) withOptionalCols.push(actionsCol)
    return withOptionalCols
  }, [showRowNumbers, rowNumberCol, columnDefs, hasActions, actionsCol])

  const wrapperStyle = useMemo<CSSProperties>(
    () => ({
      ...(height ? { height } : {}),
      ['--table-sticky-top' as string]: `${stickyTopOffset}px`,
    }),
    [height, stickyTopOffset],
  )

  return (
    <div
      className="data-table-wrapper ag-theme-alpine w-full"
      style={wrapperStyle}
    >
      <AgGridReact<TRow>
        rowData={rowData}
        columnDefs={mergedColumnDefs}
        defaultColDef={mergedDefaultColDef}
        theme="legacy"
        domLayout="autoHeight"
        pagination={pagination}
        paginationPageSize={paginationPageSize}
        enableRtl={enableRtl}
        suppressCellFocus
        rowSelection="single"
        localeText={LOCALE_TEXT_DATA_TABLE}
      />
    </div>
  )
}
