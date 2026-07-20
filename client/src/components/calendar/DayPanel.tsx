import { useMemo } from 'react'
import type { CalendarDay, DayFormValues, SederMetaMap } from '../../types/calendar.type'
import type { ApiError } from '../../api/apiError'
import { buildDaySederRows } from '../../utils/calendarHelpers'
import { formatFullDateHe } from '../../utils/time'
import { ErrorPanel } from '../ui/ErrorPanel'
import { LoadingOverlay } from '../ui/LoadingOverlay'
import { DaySederRow } from './DaySederRow'
import { DayStatusBlock } from './DayStatusBlock'
import { SidePanel } from './SidePanel'

type DayPanelProps = {
  date: string
  day: CalendarDay | undefined
  sederMap: SederMetaMap
  isPlaceholder: boolean
  isError: boolean
  onPrevDay: () => void
  onNextDay: () => void
  onClose: () => void
  onSaveDay: (values: DayFormValues) => void
  onClearDay: () => void
  saveStatus: { isPending: boolean; error: ApiError | null }
  clearStatus: { isPending: boolean; error: ApiError | null }
}

export function DayPanel({
  date,
  day,
  sederMap,
  isPlaceholder,
  isError,
  onPrevDay,
  onNextDay,
  onClose,
  onSaveDay,
  onClearDay,
  saveStatus,
  clearStatus,
}: DayPanelProps) {
  const rows = useMemo(() => buildDaySederRows(day, sederMap), [day, sederMap])

  return (
    <SidePanel
      titlePrimary={formatFullDateHe(date)}
      onPrev={onPrevDay}
      onNext={onNextDay}
      onClose={onClose}
    >
      <LoadingOverlay active={isPlaceholder}>
        {isError ? (
          <ErrorPanel variant="compact" message="שגיאה בטעינת פרטי היום." />
        ) : !day ? null : (
          <div className="flex flex-col gap-4">
            <DayStatusBlock
              key={`${day.date}:${day.day_type}:${day.day_type_source}:${day.reason ?? ''}`}
              day={day}
              onSave={onSaveDay}
              onClear={onClearDay}
              saveStatus={saveStatus}
              clearStatus={clearStatus}
            />
            {day.day_type === 'learning' ? (
              <ul className="flex flex-col gap-2">
                {rows.map((r) => (
                  <DaySederRow key={r.seder_id} row={r} />
                ))}
              </ul>
            ) : (
              <p className="rounded-lg border border-dashed border-(--color-border) bg-(--color-bg-app) px-4 py-6 text-center text-sm text-(--color-text-muted)">
                {day.day_type === 'undefined'
                  ? 'יום ללא תקופה מוגדרת'
                  : 'אין לימודים ביום זה'}
              </p>
            )}
          </div>
        )}
      </LoadingOverlay>
    </SidePanel>
  )
}
