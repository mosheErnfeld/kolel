import { read, utils } from 'xlsx'

export type ParsedExcel = {
  sheetNames: string[]
  rowsBySheet: Record<string, Record<string, unknown>[]>
  headersBySheet: Record<string, string[]>
}

export async function parseExcelFile(file: File): Promise<ParsedExcel> {
  const arrayBuffer = await file.arrayBuffer()
  const workbook = read(arrayBuffer)

  const rowsBySheet: Record<string, Record<string, unknown>[]> = {}
  const headersBySheet: Record<string, string[]> = {}

  for (const name of workbook.SheetNames) {
    const worksheet = workbook.Sheets[name]
    const headerRow = (utils.sheet_to_json(worksheet, { header: 1 })[0] ?? []) as unknown[]
    headersBySheet[name] = headerRow
      .map((h) => (h == null ? '' : String(h).trim()))
      .filter((h): h is string => h.length > 0)
    rowsBySheet[name] = utils.sheet_to_json(worksheet, { defval: '' }) as Record<string, unknown>[]
  }

  return {
    sheetNames: workbook.SheetNames,
    rowsBySheet,
    headersBySheet,
  }
}
