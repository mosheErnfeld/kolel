import type {
  AttendanceExportBonusColumn,
  AttendanceExportConfig,
  AttendanceExportResponse,
  AttendanceExportRow,
  ExportFilterId,
} from '../types/attendance.type'
import {
  buildBonusColumnDefs,
  FIXED_EXPORT_COLUMNS,
  getSystemExportColumnDef,
  type ExportColumnDef,
} from '../constants/attendanceExport'

type AvreichDayGroup = {
  key: string
  avreichId: number
  date: string
  name: string
  bonuses: Record<string, string>
  rows: AttendanceExportRow[]
}

export function groupRowsByAvreichDay(rows: AttendanceExportRow[]): AvreichDayGroup[] {
  const groups: AvreichDayGroup[] = []
  const groupsByKey = new Map<string, AvreichDayGroup>()

  for (const row of rows) {
    const key = `${row.avreich_id}|${row.date}`
    let group = groupsByKey.get(key)
    if (!group) {
      group = {
        key,
        avreichId: row.avreich_id,
        date: row.date,
        name: row.name,
        bonuses: row.bonuses,
        rows: [],
      }
      groupsByKey.set(key, group)
      groups.push(group)
    }
    group.rows.push(row)
  }

  return groups
}

export function getUniqueAvreichim(
  rows: AttendanceExportRow[],
): { avreich_id: number; name: string }[] {
  const seen = new Set<number>()
  const result: { avreich_id: number; name: string }[] = []

  for (const row of rows) {
    if (seen.has(row.avreich_id)) continue
    seen.add(row.avreich_id)
    result.push({ avreich_id: row.avreich_id, name: row.name })
  }

  return result
}

/**
 * חלוקה זרה ומכסה של שורות הייצוא. שלושת מצבי הנוכחות מסייגים `auto_exit` כדי
 * שהקדימות שלו תישמר - כולל `absent`, כי זוג-יתום (יציאה בלי כניסה) הוא
 * `row_kind='attendance'` עם `status_code='absent'` ויכול לשאת יציאה אוטומטית.
 * ארבעת מצבי האילוץ אינם זקוקים לסייג: השרת כותב בהם `auto_exit: false` קבוע.
 */
export const EVENT_FILTER_PREDICATES: Record<
  ExportFilterId,
  (row: AttendanceExportRow) => boolean
> = {
  present: (row) => row.status_code === 'present' && !row.auto_exit,
  partial: (row) => row.status_code === 'partial' && !row.auto_exit,
  absent: (row) => row.status_code === 'absent' && !row.auto_exit,
  ones_approved: (row) => row.status_code === 'ones_approved',
  ones_rejected: (row) => row.status_code === 'ones_rejected',
  ones_pending_form: (row) => row.status_code === 'ones_pending_form',
  ones_pending_approval: (row) => row.status_code === 'ones_pending_approval',
  auto_exit: (row) => row.auto_exit === true,
}

/** ריק = אין דלי נבחר = אין שורות. אין קיצור-דרך שמחזיר הכל. */
export function rowMatchesEventFilters(
  row: AttendanceExportRow,
  activeFilters: ExportFilterId[],
): boolean {
  return activeFilters.some((filterId) => EVENT_FILTER_PREDICATES[filterId](row))
}

export function filterGroups(
  groups: AvreichDayGroup[],
  config: AttendanceExportConfig,
): AvreichDayGroup[] {
  const byAvreich =
    config.avreichFilter === null
      ? groups
      : groups.filter((group) => config.avreichFilter!.includes(group.avreichId))

  const result: AvreichDayGroup[] = []
  for (const group of byAvreich) {
    if (config.rowScope === 'matching_rows') {
      const matchingRows = group.rows.filter((row) =>
        rowMatchesEventFilters(row, config.eventFilters),
      )
      if (matchingRows.length === 0) continue
      result.push({ ...group, rows: matchingRows })
    } else {
      const hasMatch = group.rows.some((row) => rowMatchesEventFilters(row, config.eventFilters))
      if (!hasMatch) continue
      result.push(group)
    }
  }

  return result
}

export function sortGroups(
  groups: AvreichDayGroup[],
  mode: AttendanceExportConfig['sortMode'],
): AvreichDayGroup[] {
  if (mode === 'date_name') return groups

  return [...groups].sort((a, b) => {
    const byName = a.name.localeCompare(b.name, 'he')
    if (byName !== 0) return byName
    if (a.avreichId !== b.avreichId) return a.avreichId - b.avreichId
    return a.date.localeCompare(b.date)
  })
}

export function reassignBonusesToFirstRow(group: AvreichDayGroup): AttendanceExportRow[] {
  return group.rows.map((row, index) => ({
    ...row,
    bonuses: index === 0 ? group.bonuses : {},
  }))
}

export function buildVisibleColumnDefs(
  config: AttendanceExportConfig,
  bonusColumns: AttendanceExportBonusColumn[],
): ExportColumnDef[] {
  const bonusDefsById = new Map(
    buildBonusColumnDefs(bonusColumns).map((def) => [def.id, def]),
  )

  const visibleDefs: ExportColumnDef[] = []
  for (const column of config.columns) {
    if (!column.visible) continue
    const def = column.id.startsWith('bonus:')
      ? bonusDefsById.get(column.id)
      : getSystemExportColumnDef(column.id)
    if (!def) continue
    visibleDefs.push(def)
  }

  return [...FIXED_EXPORT_COLUMNS, ...visibleDefs]
}

export function buildCustomExport(
  report: AttendanceExportResponse,
  config: AttendanceExportConfig,
): {
  rows: AttendanceExportRow[]
  columns: ExportColumnDef[]
  stats: { avreichCount: number; avreichDayCount: number; rowCount: number }
} {
  const groups = groupRowsByAvreichDay(report.rows)
  const filtered = filterGroups(groups, config)
  const sorted = sortGroups(filtered, config.sortMode)

  const rows = sorted.flatMap((group) => reassignBonusesToFirstRow(group))
  const columns = buildVisibleColumnDefs(config, report.bonus_columns)

  const uniqueAvreichim = new Set(sorted.map((group) => group.avreichId))

  return {
    rows,
    columns,
    stats: {
      avreichCount: uniqueAvreichim.size,
      avreichDayCount: sorted.length,
      rowCount: rows.length,
    },
  }
}
