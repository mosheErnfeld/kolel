import { useMemo } from 'react'
import type {
  CalendarDay,
  SederMetaMap,
  UpdateDayPayload,
} from '../../types/calendar.type'
import type { ApiError } from '../../api/apiError'
import { buildDaySederFormRows } from '../../utils/calendarHelpers'
import { formatFullDateHe } from '../../utils/time'
import { ErrorPanel } from '../ui/ErrorPanel'
import { LoadingOverlay } from '../ui/LoadingOverlay'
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
  onSaveDay: (payload: UpdateDayPayload) => void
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
  const sederRows = useMemo(
    () => buildDaySederFormRows(day, sederMap),
    [day, sederMap],
  )

  const sederSig = (day?.sedarim ?? [])
    .map(
      (s) =>
        `${s.seder_id}:${s.source}:${s.start_time ?? ''}:${s.end_time ?? ''}:${s.note ?? ''}`,
    )
    .join('|')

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
          <DayStatusBlock
            key={`${day.date}:${day.day_type}:${day.day_type_source}:${day.reason ?? ''}:${sederSig}`}
            day={day}
            sederRows={sederRows}
            onSave={onSaveDay}
            onClear={onClearDay}
            saveStatus={saveStatus}
            clearStatus={clearStatus}
          />
        )}
      </LoadingOverlay>
    </SidePanel>
  )
}
