import { utils, writeFile } from 'xlsx'

type FailedRow = { row: number; error: string }

export function downloadFailedRowsCsv(
  failed: FailedRow[],
  rawRowsByIndex: Record<number, Record<string, unknown>>,
  filename = 'failed-rows.xlsx',
): void {
  if (failed.length === 0) return

  const headerSet = new Set<string>()
  for (const { row } of failed) {
    const raw = rawRowsByIndex[row]
    if (raw) {
      for (const key of Object.keys(raw)) headerSet.add(key)
    }
  }

  const originalHeaders = Array.from(headerSet)
  const aoa: (string | number)[][] = [
    ['שורה', 'שגיאה', ...originalHeaders],
    ...failed.map(({ row, error }) => {
      const raw = rawRowsByIndex[row] ?? {}
      return [
        row + 1,
        error,
        ...originalHeaders.map((h) => {
          const value = raw[h]
          return value == null ? '' : String(value)
        }),
      ]
    }),
  ]

  const worksheet = utils.aoa_to_sheet(aoa)
  const workbook = utils.book_new()
  utils.book_append_sheet(workbook, worksheet, 'Failed')
  writeFile(workbook, filename)
}
