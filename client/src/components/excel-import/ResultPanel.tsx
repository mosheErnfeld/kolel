import { downloadFailedRowsCsv } from '../../lib/excel/exportFailedRows'
import type { BulkImportResult } from '../../types/excelImport.type'

type ResultPanelProps = {
  result: BulkImportResult
  rawRowsByIndex: Record<number, Record<string, unknown>>
  onClose: () => void
  onReset: () => void
}

const INLINE_LIMIT = 10
const PREVIEW_LIMIT = 5

export function ResultPanel({ result, rawRowsByIndex, onClose, onReset }: ResultPanelProps) {
  const { inserted, failed } = result
  const hasFailures = failed.length > 0
  const showAll = failed.length <= INLINE_LIMIT
  const inlineFailures = showAll ? failed : failed.slice(0, PREVIEW_LIMIT)

  return (
    <div className="flex flex-col gap-4">
      {inserted > 0 && (
        <div className="rounded-md bg-(--color-success-bg) px-3 py-2 text-sm text-(--color-success-text)">
          יובאו בהצלחה <strong>{inserted}</strong> שורות.
        </div>
      )}

      {hasFailures && (
        <div className="flex flex-col gap-2">
          <div className="rounded-md bg-(--color-danger-bg) px-3 py-2 text-sm text-(--color-danger-text)">
            <strong>{failed.length}</strong> שורות נכשלו.
          </div>

          <ul className="flex flex-col gap-1 rounded-lg border border-(--color-border) bg-(--color-bg-app) p-3 text-sm text-(--color-text-primary)">
            {inlineFailures.map(({ row, error }) => (
              <li key={row}>
                <span className="font-medium">שורה {row + 1}:</span>{' '}
                <span className="text-(--color-danger-text)">{error}</span>
              </li>
            ))}
            {!showAll && (
              <li className="text-(--color-text-muted)">
                ועוד {failed.length - PREVIEW_LIMIT} שורות נכשלו...
              </li>
            )}
          </ul>

          {!showAll && (
            <button
              type="button"
              onClick={() => downloadFailedRowsCsv(failed, rawRowsByIndex)}
              className="inline-flex self-start items-center justify-center rounded-lg border border-(--color-border) bg-(--color-bg-surface) px-4 py-2 text-sm font-medium text-(--color-text-secondary) transition hover:bg-(--color-primary-soft)"
            >
              הורד CSV של השורות שנכשלו
            </button>
          )}
        </div>
      )}

      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center justify-center rounded-lg border border-(--color-border) bg-(--color-bg-surface) px-4 py-2 text-sm font-medium text-(--color-text-secondary) transition hover:bg-(--color-primary-soft)"
        >
          ייבוא נוסף
        </button>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center justify-center rounded-lg bg-(--color-primary) px-4 py-2 text-sm font-medium text-white transition hover:bg-(--color-primary-hover)"
        >
          סגור
        </button>
      </div>
    </div>
  )
}
