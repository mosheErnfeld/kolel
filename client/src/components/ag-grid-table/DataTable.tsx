import { useCallback, useMemo, type CSSProperties, type Ref } from 'react'
import { AgGridReact } from 'ag-grid-react'
import type {
  ColDef,
  GetRowIdParams,
  GridApi,
  GridReadyEvent,
  ICellRendererParams,
  RowClassParams,
  RowClickedEvent,
  ValueGetterParams,
} from 'ag-grid-community'
import { Eye, Pencil, Trash2 } from 'lucide-react'
import 'ag-grid-community/styles/ag-grid.css'
import 'ag-grid-community/styles/ag-theme-alpine.css'
import './DataTable.css'
import { LOCALE_TEXT_DATA_TABLE } from '../../constants/localeTextDataTable'

/** colId לעמודת מס' — לשימוש ב-refreshCells (AG Grid Community + valueGetter לפי rowIndex). */
export const ROW_NUMBER_COL_ID = 'rowNumber'

function getDisplayRowNumber(
  rowIndex: number | null | undefined,
  api: GridApi | undefined,
  pagination: boolean,
  paginationPageSize: number,
): number {
  const index = rowIndex ?? 0
  if (!pagination) return index + 1
  const page = api?.paginationGetCurrentPage() ?? 0
  const pageSize = api?.paginationGetPageSize() ?? paginationPageSize
  return page * pageSize + index + 1
}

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
  onRowClicked?: (event: RowClickedEvent<TRow>) => void
  getRowClass?: (params: RowClassParams<TRow>) => string | undefined
  /**
   * החזרת מזהה ייחודי וקבוע לכל שורה (id מ-DB / hash / "kind-id" וכו').
   * שימושי בעיקר ב-Collapsible Tables: כש-rowData משתנה (הוספת/הסרת sub-rows),
   * AG Grid משתמש ב-id כדי לזהות אילו שורות זהות ולשמור על scroll position במקום
   * להתחיל מחדש מראש הטבלה.
   */
  getRowId?: (params: GetRowIdParams<TRow>) => string
  /**
   * ref ל-AgGridReact הפנימי — מאפשר ל-parent גישה ל-API של AG Grid
   * (ensureNodeVisible, getRowNode, redrawRows וכו'). שימושי לפעולות imperative כמו scroll-to-row.
   */
  gridRef?: Ref<AgGridReact<TRow>>
  /**
   * נקרא כאשר AG Grid סיים אתחול והאובייקט `api` זמין לשימוש.
   * חשוב: עד שהאירוע הזה יורה, `gridRef.current?.api` עלול להיות `undefined`.
   * שימוש אופייני: לסמן `setGridReady(true)` ולגייט פעולות imperative.
   */
  onGridReady?: (event: GridReadyEvent<TRow>) => void
  /**
   * אם true — הטבלה תמלא את הגובה של ה-parent ותנהל גלילה פנימית (domLayout="normal").
   * דורש ש-parent יוגדר עם `min-h-0` ו-`overflow-hidden` כדי שהגלילה תהיה פנימית.
   * ברירת מחדל: false (autoHeight — הטבלה גדלה לפי תוכנה).
   */
  fillParent?: boolean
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
  onRowClicked,
  getRowClass,
  getRowId,
  gridRef,
  onGridReady,
  fillParent = false,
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

  const refreshRowNumbers = useCallback(
    (api: GridApi | undefined) => {
      if (!api || !showRowNumbers) return
      api.refreshCells({ columns: [ROW_NUMBER_COL_ID], force: true })
    },
    [showRowNumbers],
  )

  const rowNumberCol: ColDef<TRow> = useMemo(
    () => ({
      colId: ROW_NUMBER_COL_ID,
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
      valueGetter: (params: ValueGetterParams<TRow>) =>
        getDisplayRowNumber(
          params.node?.rowIndex,
          params.api,
          pagination,
          paginationPageSize,
        ),
    }),
    [pagination, paginationPageSize],
  )

  const handleSortChanged = useCallback(
    ({ api }: { api: GridApi }) => refreshRowNumbers(api),
    [refreshRowNumbers],
  )

  const handleFilterChanged = useCallback(
    ({ api }: { api: GridApi }) => refreshRowNumbers(api),
    [refreshRowNumbers],
  )

  const handlePaginationChanged = useCallback(
    ({ api }: { api: GridApi }) => refreshRowNumbers(api),
    [refreshRowNumbers],
  )

  const handleRowDataUpdated = useCallback(
    ({ api }: { api: GridApi }) => refreshRowNumbers(api),
    [refreshRowNumbers],
  )

  const handleGridReady = useCallback(
    (event: GridReadyEvent<TRow>) => {
      onGridReady?.(event)
    },
    [onGridReady],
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

  const wrapperClassName = `data-table-wrapper ag-theme-alpine w-full${
    fillParent ? ' data-table-fill h-full' : ''
  }`

  return (
    <div className={wrapperClassName} style={wrapperStyle}>
      <AgGridReact<TRow>
        ref={gridRef}
        rowData={rowData}
        columnDefs={mergedColumnDefs}
        defaultColDef={mergedDefaultColDef}
        theme="legacy"
        domLayout={fillParent ? 'normal' : 'autoHeight'}
        pagination={pagination}
        paginationPageSize={paginationPageSize}
        enableRtl={enableRtl}
        enableBrowserTooltips
        suppressCellFocus
        rowSelection="single"
        animateRows
        localeText={LOCALE_TEXT_DATA_TABLE}
        onRowClicked={onRowClicked}
        getRowClass={getRowClass}
        getRowId={getRowId}
        onGridReady={handleGridReady}
        onSortChanged={showRowNumbers ? handleSortChanged : undefined}
        onFilterChanged={showRowNumbers ? handleFilterChanged : undefined}
        onPaginationChanged={showRowNumbers ? handlePaginationChanged : undefined}
        onRowDataUpdated={showRowNumbers ? handleRowDataUpdated : undefined}
      />
    </div>
  )
}
