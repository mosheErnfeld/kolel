import { useCalendarPage } from '../hooks/useCalendarPage'
import { useDayEditor } from '../hooks/useDayEditor'
import { usePeriodEditor } from '../hooks/usePeriodEditor'
import { CalendarHeader } from '../components/calendar/CalendarHeader'
import { CalendarView } from '../components/calendar/CalendarView'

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

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 p-4 md:p-6">
      <CalendarHeader
        monthLabel={monthLabel}
        sederMap={sederMap}
        onPrev={goPrevMonth}
        onNext={goNextMonth}
        onToday={goToday}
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
