import { useEffect, useMemo } from 'react'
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

export function CustomExportPanel({ report }: Props) {
  const { control, register, watch, setValue, getValues, reset } = useForm<AttendanceExportConfig>({
    defaultValues: createDefaultExportConfig(report.bonus_columns),
  })

  useEffect(() => {
    reset(createDefaultExportConfig(report.bonus_columns))
  }, [report, reset])

  const config = watch()

  const stats = useMemo(() => buildCustomExport(report, config).stats, [report, config])

  const avreichim = useMemo(() => getUniqueAvreichim(report.rows), [report])

  const noMatch = stats.rowCount === 0

  const handleExport = () => {
    exportAttendanceReport(report, getValues())
  }

  return (
    <div className="mt-4 rounded-xl border border-(--color-border) bg-(--color-bg-app) p-5">
      <h3 className="text-sm font-semibold text-(--color-text-primary)">ייצוא מותאם</h3>

      <div className="mt-3 flex flex-wrap gap-4">
        <StatChip tone="sky" label="אברכים" count={stats.avreichCount} />
        <StatChip tone="violet" label="אברך-ימים" count={stats.avreichDayCount} />
        <StatChip tone="emerald" label="שורות" count={stats.rowCount} />
      </div>

      <div className="mt-4 flex flex-col gap-3">
        <ExportColumnList
          control={control}
          register={register}
          bonusColumns={report.bonus_columns}
        />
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

      <div className="mt-4 flex flex-col gap-3">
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

      {noMatch && (
        <p className="mt-3 text-sm text-(--color-text-secondary)">
          לא נמצאו נתונים התואמים למסננים שנבחרו.
        </p>
      )}

      <div className="mt-5 flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={() => reset(createDefaultExportConfig(report.bonus_columns))}
          className={outlineBtn}
        >
          איפוס הגדרות
        </button>
        <button type="button" onClick={handleExport} disabled={noMatch} className={primaryBtn}>
          <Download className="h-4 w-4" />
          ייצוא לאקסל
        </button>
      </div>
    </div>
  )
}
