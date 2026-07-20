import { useForm } from 'react-hook-form'
import { useQuery } from '@tanstack/react-query'
import { Download } from 'lucide-react'
import { sedarimQueries } from '../../react-query/sedarim'
import { useExportAttendanceMutation } from '../../react-query/attendance'
import { SectionHeader } from '../ui/SectionHeader'
import { ErrorPanel } from '../ui/ErrorPanel'
import { exportAttendanceReport } from '../../lib/excel/exportAttendanceReport'
import { createDefaultExportConfig } from '../../constants/attendanceExport'
import { todayISO } from '../../utils/time'
import { ApiError } from '../../api/apiError'

const MAX_RANGE_DAYS = 366

type ReportFormValues = {
  seder_id: number | null
  from: string
  to: string
}

const inputClass =
  'rounded-lg border border-(--color-border) bg-(--color-bg-surface) px-3 h-9 text-sm text-(--color-text-primary) outline-none transition focus:border-(--color-primary) focus:ring-2 focus:ring-(--color-primary-soft)'

/** מספר ימים כולל-שני-הקצוות בין שני תאריכי `YYYY-MM-DD`. */
function daysInclusive(from: string, to: string): number {
  return Math.floor((Date.parse(to) - Date.parse(from)) / 86400000) + 1
}

export function AttendanceReportTab() {
  const today = todayISO()
  const monthStart = `${today.slice(0, 7)}-01`

  const sedarimQuery = useQuery(sedarimQueries.list())
  const activeSedarim = sedarimQuery.data?.filter((seder) => seder.is_active) ?? []
  const noActiveSedarim = !!sedarimQuery.data && activeSedarim.length === 0

  const exportMutation = useExportAttendanceMutation()

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<ReportFormValues>({
    defaultValues: { seder_id: null, from: monthStart, to: today },
  })

  const selectedSeder = watch('seder_id')
  const canExport =
    !!selectedSeder &&
    !noActiveSedarim &&
    !sedarimQuery.isLoading &&
    !exportMutation.isPending

  const onSubmit = handleSubmit((values) => {
    if (!values.seder_id) return
    exportMutation.mutate(
      { sederId: Number(values.seder_id), from: values.from, to: values.to },
      {
        onSuccess: (report) => {
          exportAttendanceReport(report, createDefaultExportConfig(report.bonus_columns))
        },
      },
    )
  })

  const isEmptyResult = exportMutation.isSuccess && exportMutation.data?.rows.length === 0
  const validationMessage =
    errors.from?.message ?? errors.to?.message ?? errors.seder_id?.message

  return (
    <section className="rounded-xl border border-(--color-border) bg-(--color-bg-surface) p-7 shadow-sm">
      <SectionHeader
        title="דוח נוכחות"
        description="ייצוא נתוני נוכחות יומיים לקובץ Excel, לפי סדר וטווח תאריכים."
      />

      <form onSubmit={onSubmit} className="mt-6">
        <div className="flex flex-wrap items-end gap-4">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="report-from"
              className="text-sm font-medium text-(--color-text-secondary)"
            >
              מתאריך
            </label>
            <input
              id="report-from"
              type="date"
              className={inputClass}
              {...register('from', {
                required: 'יש לבחור תאריך התחלה',
                validate: (value) =>
                  value <= today || 'הטווח מתחיל בעתיד - אין נתונים לייצוא',
              })}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="report-to"
              className="text-sm font-medium text-(--color-text-secondary)"
            >
              עד תאריך
            </label>
            <input
              id="report-to"
              type="date"
              className={inputClass}
              {...register('to', {
                required: 'יש לבחור תאריך סיום',
                validate: {
                  order: (value, form) =>
                    !form.from ||
                    value >= form.from ||
                    'תאריך הסיום חייב להיות אחרי תאריך ההתחלה',
                  range: (value, form) =>
                    !form.from ||
                    daysInclusive(form.from, value) <= MAX_RANGE_DAYS ||
                    'הטווח המרבי לייצוא הוא שנה',
                },
              })}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="report-seder"
              className="text-sm font-medium text-(--color-text-secondary)"
            >
              סדר
            </label>
            {noActiveSedarim ? (
              <p className="flex h-9 items-center text-sm text-(--color-text-muted)">
                אין סדרים פעילים במערכת.
              </p>
            ) : (
              <select
                id="report-seder"
                className={inputClass}
                disabled={sedarimQuery.isLoading || sedarimQuery.isError}
                {...register('seder_id', {
                  setValueAs: (value) => (value === '' ? null : Number(value)),
                  validate: (value) => !!value || 'יש לבחור סדר',
                })}
              >
                <option value="">
                  {sedarimQuery.isLoading ? 'טוען סדרים...' : 'בחר סדר...'}
                </option>
                {activeSedarim.map((seder) => (
                  <option key={seder.id} value={seder.id}>
                    {seder.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          <button
            type="submit"
            disabled={!canExport}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-(--color-primary) px-5 text-sm font-medium text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            {exportMutation.isPending ? 'מייצא...' : 'ייצוא לאקסל'}
          </button>
        </div>

        {validationMessage && (
          <p className="mt-3 text-sm text-red-600">{validationMessage}</p>
        )}

        {sedarimQuery.isError && (
          <div className="mt-3">
            <ErrorPanel message="שגיאה בטעינת הסדרים." variant="compact" />
          </div>
        )}

        {exportMutation.isError && (
          <div className="mt-3">
            <ErrorPanel
              variant="compact"
              message={
                exportMutation.error instanceof ApiError
                  ? exportMutation.error.message
                  : 'הייצוא נכשל. בדוק את החיבור ונסה שוב.'
              }
            />
          </div>
        )}

        {isEmptyResult && (
          <div className="mt-3 rounded-lg border border-(--color-border) bg-(--color-bg-app) p-4 text-sm text-(--color-text-secondary)">
            לא נמצאו נתונים בטווח שנבחר.
          </div>
        )}
      </form>
    </section>
  )
}
