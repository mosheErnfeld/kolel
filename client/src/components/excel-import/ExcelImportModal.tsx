import { useEffect } from 'react'
import { Modal } from '../ui/Modal'
import { useExcelImport } from '../../hooks/useExcelImport'
import { FileDropzone } from './FileDropzone'
import { SheetPicker } from './SheetPicker'
import { MappingForm } from './MappingForm'
import { PreviewPanel } from './PreviewPanel'
import { ResultPanel } from './ResultPanel'
import type {
  BulkImportResult,
  ExcelFieldDefinition,
  OnErrorStrategy,
} from '../../types/excelImport.type'
import type { ApiError } from '../../api/apiError'

type ExcelImportModalProps<TPayload> = {
  title: string
  isOpen: boolean
  onClose: () => void
  fields: ExcelFieldDefinition<TPayload>[]
  onImport: (rows: TPayload[], onError: OnErrorStrategy) => Promise<BulkImportResult>
  isImporting: boolean
  error?: ApiError | null
}

export function ExcelImportModal<TPayload>({
  title,
  isOpen,
  onClose,
  fields,
  onImport,
  isImporting,
  error = null,
}: ExcelImportModalProps<TPayload>) {
  const excel = useExcelImport<TPayload>(fields)

  useEffect(() => {
    if (!isOpen) {
      excel.resetAll()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen])

  const handleClose = () => {
    if (isImporting) return
    onClose()
  }

  const handleSubmitImport = async () => {
    const rowsToSend = excel.onError === 'skip' ? excel.validRows : excel.mappedRows
    try {
      const serverResult = await onImport(rowsToSend, excel.onError)

      if (excel.onError === 'skip' && excel.invalidRowIndexes.size > 0) {
        const clientFailed = Array.from(excel.invalidRowIndexes)
          .sort((a, b) => a - b)
          .map((rowIndex) => {
            const issue = excel.rowIssues.find((i) => i.rowIndex === rowIndex)
            return {
              row: rowIndex,
              error: issue?.message ?? 'שורה לא תקינה',
            }
          })

        excel.setImportResult({
          inserted: serverResult.inserted,
          failed: [...clientFailed, ...serverResult.failed].sort((a, b) => a.row - b.row),
        })
        return
      }

      excel.setImportResult(serverResult)
    } catch {
      // ApiError is surfaced via the `error` prop from the mutation.
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title={title}>
      <div className="flex flex-col gap-4">
        <StepIndicator step={excel.step} />

        {excel.step === 'file' && (
          <FileDropzone
            file={excel.file}
            onFileSelected={excel.handleFile}
            error={excel.clientError}
          />
        )}

        {excel.step === 'sheet' && excel.parsed && (
          <SheetPicker
            sheetNames={excel.parsed.sheetNames}
            rowCountBySheet={Object.fromEntries(
              excel.parsed.sheetNames.map((name) => [
                name,
                (excel.parsed!.rowsBySheet[name] ?? []).length,
              ]),
            )}
            onSelect={excel.setSheet}
          />
        )}

        {excel.step === 'mapping' && excel.parsed && excel.selectedSheet && (
          <MappingForm<TPayload>
            fields={fields}
            headers={excel.parsed.headersBySheet[excel.selectedSheet] ?? []}
            defaultMapping={excel.mapping}
            onBack={() => excel.goTo('file')}
            onSubmit={excel.setMapping}
          />
        )}

        {excel.step === 'preview' && (
          <PreviewPanel<TPayload>
            fields={fields}
            mappedRows={excel.mappedRows}
            rowIssues={excel.rowIssues}
            invalidRowIndexes={excel.invalidRowIndexes}
            onError={excel.onError}
            setOnError={excel.setOnError}
            onBack={() => excel.goTo('mapping')}
            onSubmit={handleSubmitImport}
            isImporting={isImporting}
            serverError={error}
          />
        )}

        {excel.step === 'result' && excel.importResult && (
          <ResultPanel
            result={excel.importResult}
            rawRowsByIndex={excel.rawRowsByIndex}
            onClose={onClose}
            onReset={excel.resetAll}
          />
        )}
      </div>
    </Modal>
  )
}

const STEPS: Array<{ id: string; label: string }> = [
  { id: 'file', label: 'קובץ' },
  { id: 'sheet', label: 'גיליון' },
  { id: 'mapping', label: 'מיפוי' },
  { id: 'preview', label: 'תצוגה מקדימה' },
  { id: 'result', label: 'סיום' },
]

function StepIndicator({ step }: { step: string }) {
  const activeIndex = STEPS.findIndex((s) => s.id === step)
  return (
    <ol className="flex flex-wrap items-center gap-2 text-xs text-(--color-text-muted)">
      {STEPS.map((s, i) => {
        const isActive = i === activeIndex
        const isDone = i < activeIndex
        return (
          <li key={s.id} className="flex items-center gap-2">
            <span
              className={`inline-flex h-6 w-6 items-center justify-center rounded-full border text-xs font-medium ${
                isActive
                  ? 'border-(--color-primary) bg-(--color-primary) text-white'
                  : isDone
                    ? 'border-(--color-primary) bg-(--color-primary-soft) text-(--color-text-primary)'
                    : 'border-(--color-border) bg-(--color-bg-surface)'
              }`}
            >
              {i + 1}
            </span>
            <span
              className={isActive ? 'font-medium text-(--color-text-primary)' : ''}
            >
              {s.label}
            </span>
            {i < STEPS.length - 1 && <span>›</span>}
          </li>
        )
      })}
    </ol>
  )
}
