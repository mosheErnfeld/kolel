import { utils, writeFile } from 'xlsx'
import type { AttendanceExportConfig, AttendanceExportResponse } from '../../types/attendance.type'
import { buildCustomExport } from '../../utils/attendanceExportCustomization'

const SHEET_NAME = 'נתונים'

/** מנקה תווים שאסורים בשם קובץ (Windows/Excel) מתוך שם הסדר. */
function sanitizeForFilename(value: string): string {
  return value.replace(/[\\/:*?"<>|]/g, '').trim()
}

function buildFilename(from: string, to: string, sederName: string): string {
  return `דוח_נוכחות_${from}_${to}_${sanitizeForFilename(sederName)}.xlsx`
}

/**
 * בונה קובץ Excel מתגובת הייצוא של השרת לפי `config` (עמודות/סינון/מיון) ומוריד אותו.
 * מחזיר `false` בלי להוריד קובץ אם אין שורות אחרי הסינון.
 */
export function exportAttendanceReport(
  report: AttendanceExportResponse,
  config: AttendanceExportConfig,
): boolean {
  const { rows, columns } = buildCustomExport(report, config)

  if (rows.length === 0) return false

  const aoa: string[][] = [
    columns.map((c) => c.header),
    ...rows.map((row) => columns.map((c) => c.accessor(row))),
  ]

  const worksheet = utils.aoa_to_sheet(aoa)
  worksheet['!autofilter'] = {
    ref: utils.encode_range({ s: { r: 0, c: 0 }, e: { r: rows.length, c: columns.length - 1 } }),
  }

  const workbook = utils.book_new()
  utils.book_append_sheet(workbook, worksheet, SHEET_NAME)
  workbook.Workbook = { Views: [{ RTL: true }] }
  writeFile(workbook, buildFilename(report.from, report.to, report.seder_name))

  return true
}
