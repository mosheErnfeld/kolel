import { useCalendarPage } from '../hooks/useCalendarPage'
import { useDayEditor } from '../hooks/useDayEditor'
import { usePeriodEditor } from '../hooks/usePeriodEditor'
import { useSederActivityDaysPopover } from '../hooks/useSederActivityDaysPopover'
import { AnchoredPopover } from '../components/calendar/AnchoredPopover'
import { CalendarHeader } from '../components/calendar/CalendarHeader'
import { CalendarView } from '../components/calendar/CalendarView'
import { SederActivityDaysPopover } from '../components/calendar/SederActivityDaysPopover'
import { formatActivityDaysTitle } from '../utils/calendarHelpers'

export function CalendarPage() {
  const {
    monthLabel,
    weeks,
    periodSegments,
    daysQuery,
    sedarimQuery,
    sederMap,
    goPrevMonth,
    goNextMonth,
    goToday,
    goToMonth,
  } = useCalendarPage()
  const periodEditor = usePeriodEditor({
    onCreated: (p) => goToMonth(p.start_date),
  })
  const dayEditor = useDayEditor({ onDateChange: goToMonth })
  const activityDaysPopover = useSederActivityDaysPopover()

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 p-4 md:p-6">
      <CalendarHeader
        monthLabel={monthLabel}
        sederMap={sederMap}
        onPrev={goPrevMonth}
        onNext={goNextMonth}
        onToday={goToday}
        openSederId={activityDaysPopover.openSederId}
        onSelectSeder={activityDaysPopover.select}
        renderSederPopover={(seder) => (
          <AnchoredPopover
            label={formatActivityDaysTitle(seder.name)}
            onClose={activityDaysPopover.close}
            align="end"
          >
            <SederActivityDaysPopover
              seder={seder}
              group={activityDaysPopover.group}
              isLoading={activityDaysPopover.isLoading}
              isError={activityDaysPopover.isError}
            />
          </AnchoredPopover>
        )}
      />
      <CalendarView
        daysQuery={daysQuery}
        sedarimQuery={sedarimQuery}
        weeks={weeks}
        segments={periodSegments}
        sederMap={sederMap}
        periodEditor={periodEditor}
        dayEditor={dayEditor}
      />
    </div>
  )
}
