export type ExcelFieldDefinition<TPayload> = {
  key: keyof TPayload & string
  label: string
  required?: boolean
  transform?: (raw: unknown) => string | undefined
  validate?: (raw: unknown, rowIndex: number) => string | null
}

export type OnErrorStrategy = 'abort' | 'skip'

export type BulkImportResult = {
  inserted: number
  failed: Array<{ row: number; error: string }>
}

export type RowValidationIssue = {
  rowIndex: number
  field: string
  message: string
}
