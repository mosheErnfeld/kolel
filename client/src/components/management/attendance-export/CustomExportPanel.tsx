import { useEffect, useId, useMemo } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Download } from 'lucide-react'
import { FilterPills } from '../../ui/FilterPills'
import { StatChip } from '../../ui/StatChip'
import { exportAttendanceReport } from '../../../lib/excel/exportAttendanceReport'
import {
  buildCustomExport,
  getUniqueAvreichim,
} from '../../../utils/attendanceExportCustomization'
import { createDefaultExportConfig } from '../../../constants/attendanceExport'
import { ExportColumnList } from './ExportColumnList'
import { ExportAvreichFilter } from './ExportAvreichFilter'
import { ExportEventFilter } from './ExportEventFilter'
import type {
  AttendanceExportConfig,
  AttendanceExportResponse,
  ExportRowScope,
  ExportSortMode,
} from '../../../types/attendance.type'

type Props = { report: AttendanceExportResponse }

const primaryBtn =
  'inline-flex h-9 items-center gap-2 rounded-lg bg-(--color-primary) px-5 text-sm font-medium text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50'
const outlineBtn =
  'inline-flex h-9 items-center gap-2 rounded-lg border border-(--color-border) bg-(--color-bg-surface) px-5 text-sm font-medium text-(--color-text-secondary) transition hover:bg-(--color-primary-soft) hover:text-(--color-primary)'

/**
 * מבדיל בין סל ריק ("לא נבחר כלום") לבין סינון תקף שאין לו שורות תואמות.
 * סל ריק תמיד גורר `rowCount === 0`, ולכן הוא נבדק ראשון.
 */
function getBlockMessage(config: AttendanceExportConfig, rowCount: number): string | null {
  const noEvents = config.eventFilters.length === 0
  const noAvreichim = config.avreichFilter?.length === 0

  if (noEvents && noAvreichim) return 'לא נבחרו אירועים ולא נבחרו אברכים - אין מה לייצא.'
  if (noEvents) return 'לא נבחרו אירועים - יש לסמן לפחות אירוע אחד כדי לייצא.'
  if (noAvreichim) return 'לא נבחרו אברכים - יש לסמן לפחות אברך אחד כדי לייצא.'
  if (rowCount === 0) return 'לא נמצאו נתונים התואמים למסננים שנבחרו.'
  return null
}

export function CustomExportPanel({ report }: Props) {
  const { control, register, watch, setValue, getValues, reset } = useForm<AttendanceExportConfig>({
    defaultValues: createDefaultExportConfig(report.bonus_columns),
  })

  useEffect(() => {
    reset(createDefaultExportConfig(report.bonus_columns))
  }, [report, reset])

  const config = watch()

  const { columns, stats } = useMemo(() => buildCustomExport(report, config), [report, config])

  const avreichim = useMemo(() => getUniqueAvreichim(report.rows), [report])

  const blockMessage = getBlockMessage(config, stats.rowCount)
  const blockMessageId = useId()

  const handleExport = () => {
    exportAttendanceReport(report, getValues())
  }

  return (
    <div className="mt-4 rounded-xl border border-(--color-border) bg-(--color-bg-app) p-5">
      <h3 className="text-sm font-semibold text-(--color-text-primary)">ייצוא מותאם</h3>

      <div className="mt-4 flex flex-col gap-4 xl:flex-row xl:items-start">
        <div className="flex flex-1 flex-col gap-3">
          <Controller
            control={control}
            name="avreichFilter"
            render={({ field }) => (
              <ExportAvreichFilter
                avreichim={avreichim}
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
          <Controller
            control={control}
            name="eventFilters"
            render={({ field }) => (
              <ExportEventFilter value={field.value} onChange={field.onChange} />
            )}
          />
        </div>

        <div className="flex flex-1 flex-col gap-3">
          <ExportColumnList
            control={control}
            register={register}
            bonusColumns={report.bonus_columns}
          />
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:gap-8">
        <div role="group" aria-label="אופן הצגה">
          <span className="mb-1.5 block text-sm font-medium text-(--color-text-secondary)">
            אופן הצגה
          </span>
          <FilterPills<ExportRowScope>
            items={[
              { key: 'all_day_rows', label: 'כל שורות היום' },
              { key: 'matching_rows', label: 'רק שורות תואמות' },
            ]}
            value={config.rowScope}
            onChange={(v) => setValue('rowScope', v)}
          />
        </div>

        <div role="group" aria-label="מיון">
          <span className="mb-1.5 block text-sm font-medium text-(--color-text-secondary)">
            מיון
          </span>
          <FilterPills<ExportSortMode>
            items={[
              { key: 'date_name', label: 'תאריך ואז שם' },
              { key: 'name_date', label: 'שם ואז תאריך' },
            ]}
            value={config.sortMode}
            onChange={(v) => setValue('sortMode', v)}
          />
        </div>
      </div>

      <div className="sticky bottom-0 z-10 -mx-5 -mb-5 mt-5 rounded-b-xl border-t border-(--color-border) bg-(--color-bg-app) px-5 py-3">
        <ol
          aria-label="עמודות הקובץ בסדר התצוגה"
          className="flex gap-2 overflow-x-auto text-xs text-(--color-text-muted)"
        >
          {columns.map((col) => (
            <li
              key={col.id}
              className="shrink-0 whitespace-nowrap rounded-md bg-(--color-bg-surface) px-2 py-1"
            >
              {col.header}
            </li>
          ))}
        </ol>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4">
            <StatChip tone="sky" label="אברכים" count={stats.avreichCount} />
            <StatChip tone="violet" label="אברך-ימים" count={stats.avreichDayCount} />
            <StatChip tone="emerald" label="שורות" count={stats.rowCount} />
          </div>

          {blockMessage && (
            <p id={blockMessageId} className="flex-1 text-center text-sm text-(--color-text-secondary)">
              {blockMessage}
            </p>
          )}

          <div className="flex shrink-0 items-center gap-3">
            <button
              type="button"
              onClick={() => reset(createDefaultExportConfig(report.bonus_columns))}
              className={outlineBtn}
            >
              איפוס הגדרות
            </button>
            <button
              type="button"
              onClick={handleExport}
              disabled={blockMessage !== null}
              aria-describedby={blockMessage ? blockMessageId : undefined}
              className={primaryBtn}
            >
              <Download className="h-4 w-4" />
              ייצוא לאקסל
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
