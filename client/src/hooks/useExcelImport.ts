import { useCallback, useMemo, useState } from 'react'
import { parseExcelFile, type ParsedExcel } from '../lib/excel/parseExcelFile'
import { MAX_FILE_SIZE_BYTES, MAX_ROWS } from '../lib/excel/limits'
import type {
  BulkImportResult,
  ExcelFieldDefinition,
  OnErrorStrategy,
  RowValidationIssue,
} from '../types/excelImport.type'

export type ImportStep = 'file' | 'sheet' | 'mapping' | 'preview' | 'result'

const NONE = '__none__' as const
export const UNMAPPED_SENTINEL = NONE

type UseExcelImportReturn<TPayload> = {
  step: ImportStep
  file: File | null
  parsed: ParsedExcel | null
  selectedSheet: string | null
  mapping: Record<string, string | null>
  onError: OnErrorStrategy
  clientError: string | null
  importResult: BulkImportResult | null

  rawRows: Record<string, unknown>[]
  rawRowsByIndex: Record<number, Record<string, unknown>>
  mappedRows: TPayload[]
  rowIssues: RowValidationIssue[]
  validRows: TPayload[]
  invalidRowIndexes: Set<number>

  handleFile: (file: File) => Promise<void>
  setSheet: (name: string) => void
  setMapping: (mapping: Record<string, string | null>) => void
  setOnError: (strategy: OnErrorStrategy) => void
  goTo: (step: ImportStep) => void
  setImportResult: (result: BulkImportResult) => void
  resetAll: () => void
  back: () => void
}

const BACK_STEP: Record<ImportStep, ImportStep> = {
  file: 'file',
  sheet: 'file',
  mapping: 'file',
  preview: 'mapping',
  result: 'preview',
}

export function useExcelImport<TPayload>(
  fields: ExcelFieldDefinition<TPayload>[],
): UseExcelImportReturn<TPayload> {
  const [step, setStep] = useState<ImportStep>('file')
  const [file, setFile] = useState<File | null>(null)
  const [parsed, setParsed] = useState<ParsedExcel | null>(null)
  const [selectedSheet, setSelectedSheet] = useState<string | null>(null)
  const [mapping, setMappingState] = useState<Record<string, string | null>>({})
  const [onError, setOnError] = useState<OnErrorStrategy>('abort')
  const [clientError, setClientError] = useState<string | null>(null)
  const [importResult, setImportResultState] = useState<BulkImportResult | null>(null)

  const rawRows = useMemo<Record<string, unknown>[]>(() => {
    if (!parsed || !selectedSheet) return []
    return parsed.rowsBySheet[selectedSheet] ?? []
  }, [parsed, selectedSheet])

  const rawRowsByIndex = useMemo<Record<number, Record<string, unknown>>>(() => {
    const map: Record<number, Record<string, unknown>> = {}
    rawRows.forEach((row, i) => {
      map[i] = row
    })
    return map
  }, [rawRows])

  const mappedRows = useMemo<TPayload[]>(() => {
    if (rawRows.length === 0) return []
    return rawRows.map((row) => {
      const mapped = {} as Record<string, string | undefined>
      for (const field of fields) {
        const excelHeader = mapping[field.key]
        if (!excelHeader || excelHeader === NONE) {
          mapped[field.key] = ''
          continue
        }
        const raw = row[excelHeader]
        const value = field.transform ? field.transform(raw) : raw == null ? '' : String(raw)
        mapped[field.key] = value ?? ''
      }
      return mapped as TPayload
    })
  }, [rawRows, fields, mapping])

  const rowIssues = useMemo<RowValidationIssue[]>(() => {
    const issues: RowValidationIssue[] = []
    rawRows.forEach((row, rowIndex) => {
      for (const field of fields) {
        const excelHeader = mapping[field.key]
        const raw = excelHeader && excelHeader !== NONE ? row[excelHeader] : undefined
        const value = field.transform ? field.transform(raw) : raw == null ? undefined : String(raw)

        if (field.required) {
          const isEmpty = value == null || value === ''
          if (isEmpty) {
            issues.push({
              rowIndex,
              field: field.key,
              message: `${field.label} הוא שדה חובה`,
            })
            continue
          }
        }

        if (field.validate) {
          const msg = field.validate(raw, rowIndex)
          if (msg) {
            issues.push({ rowIndex, field: field.key, message: msg })
          }
        }
      }
    })
    return issues
  }, [rawRows, fields, mapping])

  const invalidRowIndexes = useMemo<Set<number>>(() => {
    const set = new Set<number>()
    for (const issue of rowIssues) set.add(issue.rowIndex)
    return set
  }, [rowIssues])

  const validRows = useMemo<TPayload[]>(
    () => mappedRows.filter((_row, i) => !invalidRowIndexes.has(i)),
    [mappedRows, invalidRowIndexes],
  )

  const handleFile = useCallback(async (selected: File) => {
    setClientError(null)
    setImportResultState(null)
    if (selected.size > MAX_FILE_SIZE_BYTES) {
      setClientError(`הקובץ גדול מדי. גודל מקסימלי: ${MAX_FILE_SIZE_BYTES / (1024 * 1024)}MB`)
      return
    }
    try {
      const result = await parseExcelFile(selected)
      if (result.sheetNames.length === 0) {
        setClientError('הקובץ ריק או לא תקין')
        return
      }
      const firstSheet = result.sheetNames[0]
      const firstSheetRows = result.rowsBySheet[firstSheet] ?? []
      if (result.sheetNames.length === 1 && firstSheetRows.length > MAX_ROWS) {
        setClientError(`הקובץ מכיל ${firstSheetRows.length} שורות. מקסימום מותר: ${MAX_ROWS}`)
        return
      }
      setFile(selected)
      setParsed(result)
      if (result.sheetNames.length === 1) {
        setSelectedSheet(firstSheet)
        setStep('mapping')
      } else {
        setSelectedSheet(null)
        setStep('sheet')
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'שגיאה בקריאת הקובץ'
      setClientError(`שגיאה בקריאת הקובץ: ${msg}`)
    }
  }, [])

  const setSheet = useCallback(
    (name: string) => {
      if (!parsed) return
      const rows = parsed.rowsBySheet[name] ?? []
      if (rows.length > MAX_ROWS) {
        setClientError(`הגיליון מכיל ${rows.length} שורות. מקסימום מותר: ${MAX_ROWS}`)
        return
      }
      setClientError(null)
      setSelectedSheet(name)
      setStep('mapping')
    },
    [parsed],
  )

  const setMapping = useCallback((next: Record<string, string | null>) => {
    setMappingState(next)
    setStep('preview')
  }, [])

  const goTo = useCallback((next: ImportStep) => {
    setStep(next)
  }, [])

  const back = useCallback(() => {
    setStep((current) => BACK_STEP[current])
  }, [])

  const setImportResult = useCallback((result: BulkImportResult) => {
    setImportResultState(result)
    setStep('result')
  }, [])

  const resetAll = useCallback(() => {
    setStep('file')
    setFile(null)
    setParsed(null)
    setSelectedSheet(null)
    setMappingState({})
    setOnError('abort')
    setClientError(null)
    setImportResultState(null)
  }, [])

  return {
    step,
    file,
    parsed,
    selectedSheet,
    mapping,
    onError,
    clientError,
    importResult,
    rawRows,
    rawRowsByIndex,
    mappedRows,
    rowIssues,
    validRows,
    invalidRowIndexes,
    handleFile,
    setSheet,
    setMapping,
    setOnError,
    goTo,
    setImportResult,
    resetAll,
    back,
  }
}
