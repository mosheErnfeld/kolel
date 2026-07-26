import type {
  AttendanceExportBonusColumn,
  AttendanceExportConfig,
  AttendanceExportRow,
  ExportColumnId,
  ExportFilterId,
} from '../types/attendance.type'

export type ExportColumnDef = {
  id: ExportColumnId | 'date' | 'name'
  header: string
  accessor: (row: AttendanceExportRow) => string
}

export const FIXED_EXPORT_COLUMNS: ExportColumnDef[] = [
  { id: 'date', header: 'תאריך', accessor: (r) => r.date },
  { id: 'name', header: 'שם', accessor: (r) => r.name },
]

export const SYSTEM_EXPORT_COLUMNS: ExportColumnDef[] = [
  { id: 'avreich_id', header: 'מזהה', accessor: (r) => String(r.avreich_id) },
  { id: 'personal_code', header: 'קוד אישי', accessor: (r) => r.personal_code },
  { id: 'status', header: 'סטטוס', accessor: (r) => r.status },
  { id: 'arrived_on_time', header: 'בזמן?', accessor: (r) => r.arrived_on_time },
  { id: 'stayed_to_end', header: 'עד הסוף?', accessor: (r) => r.stayed_to_end },
  { id: 'entry_time', header: 'שעת כניסה', accessor: (r) => r.entry_time },
  { id: 'exit_time', header: 'שעת יציאה', accessor: (r) => r.exit_time },
  { id: 'duration', header: 'סך שעות', accessor: (r) => r.duration },
  { id: 'note', header: 'הערה', accessor: (r) => r.note },
]

const SYSTEM_EXPORT_COLUMNS_MAP: Map<ExportColumnId, ExportColumnDef> = new Map(
  SYSTEM_EXPORT_COLUMNS.map((def) => [def.id as ExportColumnId, def]),
)

export function getSystemExportColumnDef(id: ExportColumnId): ExportColumnDef | undefined {
  return SYSTEM_EXPORT_COLUMNS_MAP.get(id)
}

export function buildBonusColumnDefs(
  bonusColumns: AttendanceExportBonusColumn[],
): ExportColumnDef[] {
  return bonusColumns.map((col) => ({
    id: `bonus:${col.code}`,
    header: col.name,
    accessor: (r) => r.bonuses[col.code] ?? '',
  }))
}

export function createDefaultExportConfig(
  bonusColumns: AttendanceExportBonusColumn[],
): AttendanceExportConfig {
  const bonusIds = bonusColumns.map((col): ExportColumnId => `bonus:${col.code}`)

  const columnOrder: ExportColumnId[] = [
    'avreich_id',
    'personal_code',
    'status',
    'arrived_on_time',
    'stayed_to_end',
    'entry_time',
    'exit_time',
    'duration',
    ...bonusIds,
    'note',
  ]

  const defaultVisible: Partial<Record<ExportColumnId, boolean>> = {
    avreich_id: false,
    personal_code: false,
  }

  return {
    columns: columnOrder.map((id) => ({
      id,
      visible: defaultVisible[id] ?? true,
    })),
    avreichFilter: null,
    eventFilters: [],
    rowScope: 'all_day_rows',
    sortMode: 'date_name',
  }
}

export type ExportEventFilterDef = { id: ExportFilterId; label: string }

export type ExportEventFilterGroup = { legend: string; filters: ExportEventFilterDef[] }

export const EXPORT_EVENT_FILTER_GROUPS: ExportEventFilterGroup[] = [
  {
    legend: 'מצבי נוכחות',
    filters: [
      { id: 'present', label: 'נוכח' },
      { id: 'partial', label: 'חלקי' },
      { id: 'absent', label: 'חסר' },
      { id: 'auto_exit', label: 'יציאה אוטומטית' },
    ],
  },
  {
    legend: 'אילוצים',
    filters: [
      { id: 'ones_any', label: 'כל אילוץ' },
      { id: 'ones_pending_form', label: 'אילוץ - ממתין לטופס' },
      { id: 'ones_pending_approval', label: 'אילוץ - ממתין לאישור' },
      { id: 'ones_approved', label: 'אילוץ - אושר' },
      { id: 'ones_rejected', label: 'אילוץ - נדחה' },
    ],
  },
]

/** קיצור נפרד - מוצג לצד המסננים המפורטים, לא בתוך קבוצה. */
export const EXPORT_PENDING_ATTENTION_FILTER: ExportEventFilterDef = {
  id: 'pending_attention',
  label: 'ממתינים לטיפול',
}
