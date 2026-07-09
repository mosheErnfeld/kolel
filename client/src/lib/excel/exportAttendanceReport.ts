import { utils, writeFile } from 'xlsx'
import type { AttendanceExportResponse } from '../../types/attendance.type'

const FIXED_HEADERS = [
  'תאריך',
  'שם',
  'סטטוס',
  'בזמן?',
  'עד הסוף?',
  'שעת כניסה',
  'שעת יציאה',
  'סך שעות',
] as const

const NOTE_HEADER = 'הערה'

const SHEET_NAME = 'נתונים'

/** מנקה תווים שאסורים בשם קובץ (Windows/Excel) מתוך שם הסדר. */
function sanitizeForFilename(value: string): string {
  return value.replace(/[\\/:*?"<>|]/g, '').trim()
}

function buildFilename(from: string, to: string, sederName: string): string {
  return `דוח_נוכחות_${from}_${to}_${sanitizeForFilename(sederName)}.xlsx`
}

/**
 * בונה קובץ Excel מתגובת הייצוא של השרת ומוריד אותו.
 * כל הערכים כבר מפורמטים-לתצוגה בשרת - כאן רק סידור לעמודות.
 */
export function exportAttendanceReport(report: AttendanceExportResponse): void {
  const bonusHeaders = report.bonus_columns.map((col) => col.name)
  const aoa: string[][] = [
    [...FIXED_HEADERS, ...bonusHeaders, NOTE_HEADER],
    ...report.rows.map((row) => [
      row.date,
      row.name,
      row.status,
      row.arrived_on_time,
      row.stayed_to_end,
      row.entry_time,
      row.exit_time,
      row.duration,
      ...report.bonus_columns.map((col) => row.bonuses[col.code] ?? ''),
      row.note,
    ]),
  ]

  const worksheet = utils.aoa_to_sheet(aoa)

  const workbook = utils.book_new()
  utils.book_append_sheet(workbook, worksheet, SHEET_NAME)
  workbook.Workbook = { Views: [{ RTL: true }] }
  writeFile(workbook, buildFilename(report.from, report.to, report.seder_name))
}
