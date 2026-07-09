import type {
  ExcelFieldDefinition,
  OnErrorStrategy,
  RowValidationIssue,
} from '../../types/excelImport.type'
import type { ApiError } from '../../api/apiError'

type PreviewPanelProps<TPayload> = {
  fields: ExcelFieldDefinition<TPayload>[]
  mappedRows: TPayload[]
  rowIssues: RowValidationIssue[]
  invalidRowIndexes: Set<number>
  onError: OnErrorStrategy
  setOnError: (strategy: OnErrorStrategy) => void
  onBack: () => void
  onSubmit: () => void
  isImporting: boolean
  serverError: ApiError | null
}

const PREVIEW_ROWS = 5

export function PreviewPanel<TPayload>({
  fields,
  mappedRows,
  rowIssues,
  invalidRowIndexes,
  onError,
  setOnError,
  onBack,
  onSubmit,
  isImporting,
  serverError,
}: PreviewPanelProps<TPayload>) {
  const total = mappedRows.length
  const invalidCount = invalidRowIndexes.size
  const validCount = total - invalidCount
  const previewRows = mappedRows.slice(0, PREVIEW_ROWS)

  const issueByRowField = new Map<string, RowValidationIssue>()
  for (const issue of rowIssues) {
    issueByRowField.set(`${issue.rowIndex}:${issue.field}`, issue)
  }

  const blockedByAbort = onError === 'abort' && invalidCount > 0
  const blockedByNothingValid = validCount === 0

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2 rounded-lg border border-(--color-border) bg-(--color-bg-app) p-4 text-sm">
        <div className="text-(--color-text-primary)">
          נקראו <strong>{total}</strong> שורות
          {invalidCount > 0 && (
            <>
              {' '}· מהן <strong className="text-(--color-danger-text)">{invalidCount}</strong>{' '}
              בעייתיות (שדות חובה חסרים או לא תקינים)
            </>
          )}
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border border-(--color-border)">
        <table className="min-w-full text-sm">
          <thead className="bg-(--color-bg-app) text-(--color-text-secondary)">
            <tr>
              <th className="px-3 py-2 text-right font-medium">#</th>
              {fields.map((field) => (
                <th key={field.key} className="px-3 py-2 text-right font-medium">
                  {field.label}
                  {field.required ? ' *' : ''}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {previewRows.map((row, i) => {
              const hasIssue = invalidRowIndexes.has(i)
              return (
                <tr
                  key={i}
                  className={`border-t border-(--color-border) ${
                    hasIssue ? 'bg-(--color-danger-bg)' : ''
                  }`}
                >
                  <td className="px-3 py-2 text-(--color-text-muted)">{i + 1}</td>
                  {fields.map((field) => {
                    const issue = issueByRowField.get(`${i}:${field.key}`)
                    const value = (row as Record<string, unknown>)[field.key]
                    return (
                      <td
                        key={field.key}
                        className={`px-3 py-2 text-(--color-text-primary) ${
                          issue ? 'text-(--color-danger-text)' : ''
                        }`}
                        title={issue?.message}
                      >
                        {value == null || value === '' ? (
                          <span className="text-(--color-text-muted)">—</span>
                        ) : (
                          String(value)
                        )}
                      </td>
                    )
                  })}
                </tr>
              )
            })}
            {previewRows.length === 0 && (
              <tr>
                <td
                  className="px-3 py-6 text-center text-(--color-text-muted)"
                  colSpan={fields.length + 1}
                >
                  אין שורות לתצוגה
                </td>
              </tr>
            )}
          </tbody>
        </table>
        {total > PREVIEW_ROWS && (
          <div className="border-t border-(--color-border) bg-(--color-bg-app) px-3 py-2 text-xs text-(--color-text-muted)">
            מציג {PREVIEW_ROWS} מתוך {total} שורות
          </div>
        )}
      </div>

      <fieldset className="flex flex-col gap-2 rounded-lg border border-(--color-border) p-3">
        <legend className="px-2 text-sm font-medium text-(--color-text-secondary)">
          מה לעשות במקרה של שגיאה?
        </legend>
        <label className="flex cursor-pointer items-start gap-2 text-sm text-(--color-text-primary)">
          <input
            type="radio"
            name="on_error"
            value="abort"
            checked={onError === 'abort'}
            onChange={() => setOnError('abort')}
            className="mt-1"
          />
          <span>
            <strong>הכל או כלום</strong> — אם שורה אחת נכשלת, שום דבר לא נשמר (מומלץ אם הנתונים
            קריטיים)
          </span>
        </label>
        <label className="flex cursor-pointer items-start gap-2 text-sm text-(--color-text-primary)">
          <input
            type="radio"
            name="on_error"
            value="skip"
            checked={onError === 'skip'}
            onChange={() => setOnError('skip')}
            className="mt-1"
          />
          <span>
            <strong>דלג על שגויות</strong> — שורות תקינות ישמרו, שורות שגויות יוחזרו לסקירה
          </span>
        </label>
      </fieldset>

      {blockedByAbort && (
        <div className="rounded-md bg-(--color-danger-bg) px-3 py-2 text-sm text-(--color-danger-text)">
          במצב "הכל או כלום" לא ניתן לייבא כאשר יש שורות בעייתיות. תקן את הקובץ או בחר "דלג על
          שגויות".
        </div>
      )}
      {!blockedByAbort && blockedByNothingValid && (
        <div className="rounded-md bg-(--color-danger-bg) px-3 py-2 text-sm text-(--color-danger-text)">
          אין שורות תקינות לייבוא.
        </div>
      )}

      {serverError && (
        <div className="rounded-md bg-(--color-danger-bg) px-3 py-2 text-sm text-(--color-danger-text)">
          {serverError.message}
        </div>
      )}

      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          disabled={isImporting}
          className="inline-flex items-center justify-center rounded-lg border border-(--color-border) bg-(--color-bg-surface) px-4 py-2 text-sm font-medium text-(--color-text-secondary) transition hover:bg-(--color-primary-soft) disabled:cursor-not-allowed disabled:opacity-60"
        >
          חזור למיפוי
        </button>
        <button
          type="button"
          onClick={onSubmit}
          disabled={isImporting || blockedByAbort || blockedByNothingValid}
          className="inline-flex items-center justify-center rounded-lg bg-(--color-primary) px-4 py-2 text-sm font-medium text-white transition hover:bg-(--color-primary-hover) disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isImporting ? 'מייבא...' : `ייבא ${onError === 'skip' ? validCount : total} שורות`}
        </button>
      </div>
    </div>
  )
}
