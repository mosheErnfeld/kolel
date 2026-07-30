import { Loader2, Plus } from 'lucide-react'
import type { UseQueryResult } from '@tanstack/react-query'
import type {
  CalendarDay,
  CalendarDaysResponse,
  SederMetaMap,
} from '../../types/calendar.type'
import type { SederSummary } from '../../types/seder.type'
import type { PeriodSegment } from '../../utils/calendarHelpers'
import { deriveMonthCoverage, toPeriodFormValues } from '../../utils/calendarHelpers'
import type { DayEditor } from '../../hooks/useDayEditor'
import type { PeriodEditor } from '../../hooks/usePeriodEditor'
import { ErrorPanel } from '../ui/ErrorPanel'
import { LoadingOverlay } from '../ui/LoadingOverlay'
import { AnchoredPopover } from './AnchoredPopover'
import { DayPanel } from './DayPanel'
import { MonthGrid } from './MonthGrid'
import { PeriodBar } from './PeriodBar'
import { PeriodForm } from './PeriodForm'

type CalendarViewProps = {
  daysQuery: UseQueryResult<CalendarDaysResponse>
  sedarimQuery: UseQueryResult<SederSummary[]>
  weeks: (CalendarDay | null)[][]
  segments: PeriodSegment[]
  sederMap: SederMetaMap
  periodEditor: PeriodEditor
  dayEditor: DayEditor
}

export function CalendarView({
  daysQuery,
  sedarimQuery,
  weeks,
  segments,
  sederMap,
  periodEditor,
  dayEditor,
}: CalendarViewProps) {
  if (daysQuery.isLoading || sedarimQuery.isLoading) {
    return (
      <div className="flex flex-1 items-center justify-center py-16" role="status" aria-label="טוען...">
        <Loader2 className="h-8 w-8 animate-spin text-(--color-primary)" />
      </div>
    )
  }

  if (daysQuery.isError || sedarimQuery.isError) {
    return (
      <ErrorPanel message="שגיאה בטעינת נתוני לוח השנה." variant="compact" />
    )
  }

  const noPeriods = periodEditor.periodsCount === 0
  const coverage = deriveMonthCoverage(segments)

  const createPopover =
    periodEditor.isCreating && periodEditor.createDefaults ? (
      <AnchoredPopover label="תקופה חדשה" onClose={periodEditor.close}>
        <PeriodForm
          defaultValues={periodEditor.createDefaults}
          onSubmit={periodEditor.submitCreate}
          onCancel={periodEditor.close}
          submitLabel="הוסף"
          isSubmitting={periodEditor.createStatus.isPending}
          error={periodEditor.createStatus.error}
        />
      </AnchoredPopover>
    ) : null

  return (
    <LoadingOverlay active={daysQuery.isPlaceholderData}>
      {noPeriods ? (
        <div className="relative rounded-xl border border-dashed border-(--color-border) bg-(--color-bg-app) p-10 text-center">
          <p className="text-(--color-text-secondary)">
            אין אף תקופה מוגדרת. הגדר את הזמן הנוכחי.
          </p>
          <button
            type="button"
            aria-haspopup="dialog"
            aria-expanded={periodEditor.isCreatingAppend}
            onClick={() => periodEditor.openCreateAppend()}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-(--color-primary) px-4 py-2 text-sm font-medium text-white transition hover:bg-(--color-primary-hover)"
          >
            <Plus className="h-4 w-4" aria-hidden />
            הוסף תקופה
          </button>
          {createPopover}
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col gap-4">
          <div className="relative flex flex-wrap items-start gap-2">
            <PeriodBar
              segments={segments}
              openPeriodId={periodEditor.openPeriodId}
              openGapKey={periodEditor.gapKey}
              onSelect={(p) => periodEditor.openEdit(p.id)}
              onCreateFromGap={(seg) =>
                periodEditor.openCreateFromGap(seg.from, seg.to)
              }
              renderPopover={() =>
                periodEditor.editingPeriod ? (
                  <AnchoredPopover label="עריכת תקופה" onClose={periodEditor.close}>
                    <PeriodForm
                      defaultValues={toPeriodFormValues(periodEditor.editingPeriod)}
                      onSubmit={periodEditor.submitEdit}
                      onCancel={periodEditor.close}
                      onDelete={periodEditor.confirmDelete}
                      submitLabel="שמור"
                      isSubmitting={periodEditor.updateStatus.isPending}
                      isDeleting={periodEditor.deleteStatus.isPending}
                      error={periodEditor.updateStatus.error}
                      deleteError={periodEditor.deleteStatus.error}
                    />
                  </AnchoredPopover>
                ) : null
              }
            />
            <button
              type="button"
              aria-haspopup="dialog"
              aria-expanded={periodEditor.isCreatingAppend}
              onClick={() => periodEditor.openCreateAppend()}
              className="inline-flex items-center gap-1 rounded-full border border-dashed border-(--color-border) px-2.5 py-1 text-xs font-medium text-(--color-text-secondary) transition hover:bg-(--color-primary-soft) hover:text-(--color-text-primary)"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden />
              הוסף תקופה
            </button>
            {createPopover}
          </div>
          {coverage === 'partial' && (
            <div
              role="status"
              className="rounded-md bg-(--color-warning-bg) px-3 py-2 text-sm text-(--color-warning-text)"
            >
              יש בחודש זה ימים ללא תקופה מוגדרת
            </div>
          )}
          <div className="flex min-h-0 flex-1 gap-4">
            <div className="min-h-0 min-w-0 flex-1 overflow-auto">
              <MonthGrid
                weeks={weeks}
                sederMap={sederMap}
                onDayClick={(day) => dayEditor.select(day.date)}
                selectedDate={dayEditor.selectedDate}
              />
            </div>
            <div
              className={`min-h-0 shrink-0 overflow-hidden transition-[width] duration-300 ${
                dayEditor.isOpen ? 'w-[360px]' : 'w-0'
              }`}
            >
              {dayEditor.isOpen && (
                <DayPanel
                  date={dayEditor.selectedDate!}
                  day={dayEditor.day}
                  sederMap={sederMap}
                  isPlaceholder={dayEditor.dayQuery.isPlaceholderData}
                  isError={dayEditor.dayQuery.isError}
                  onPrevDay={dayEditor.goPrevDay}
                  onNextDay={dayEditor.goNextDay}
                  onClose={dayEditor.close}
                  onSaveDay={dayEditor.saveDay}
                  onClearDay={dayEditor.clearDay}
                  saveStatus={dayEditor.saveStatus}
                  clearStatus={dayEditor.clearStatus}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </LoadingOverlay>
  )
}
