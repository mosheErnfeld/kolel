import { ChevronLeft, ChevronRight } from 'lucide-react'
import { AttendanceView } from '../components/attendance/AttendanceView'
import { AttendanceWeeklyView } from '../components/attendance/AttendanceWeeklyView'
import { AttendanceMonthlyView } from '../components/attendance/AttendanceMonthlyView'
import { AttendanceRowDetailDrawer } from '../components/attendance/AttendanceRowDetailDrawer'
import { SederSelector } from '../components/attendance/SederSelector'
import { AttendanceTopBar } from '../components/attendance/AttendanceTopBar'
import { PeriodNavigator } from '../components/attendance/PeriodNavigator'
import { useAttendancePage } from '../hooks/useAttendancePage'
import { useAttendanceWeekly } from '../hooks/useAttendanceWeekly'
import { useAttendanceMonthly } from '../hooks/useAttendanceMonthly'
import { addDaysISO, todayISO } from '../utils/time'

const dayNavBtnClass =
  'inline-flex h-9 w-9 items-center justify-center rounded-lg border border-(--color-border) bg-(--color-bg-surface) text-(--color-text-secondary) transition hover:bg-(--color-primary-soft) hover:text-(--color-primary) disabled:cursor-not-allowed disabled:opacity-40'

type ViewId = 'daily' | 'weekly' | 'monthly'

const TAB_LABELS: Array<{ id: ViewId; label: string }> = [
  { id: 'daily', label: 'יומי' },
  { id: 'weekly', label: 'שבועי' },
  { id: 'monthly', label: 'חודשי' },
]

export function AttendancePage() {
  const {
    selectedDate,
    setSelectedDate,
    setSelectedSederId,
    sedarimQuery,
    effectiveSederId,
    attendanceQuery,
    activeModal,
    activeRow,
    sederInfo,
    activeView,
    setActiveView,
    pendingFocus,
    focusInDaily,
    clearPendingFocus,
    openDetail,
    closeModal,
    bonus,
    exportActions,
  } = useAttendancePage()

  const weekly = useAttendanceWeekly(effectiveSederId)
  const monthly = useAttendanceMonthly(effectiveSederId)

  const today = todayISO()

  const dailyControls = (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => setSelectedDate(today)}
        disabled={selectedDate === today}
        className="rounded-lg border border-(--color-border) bg-(--color-bg-surface) px-3 h-9 text-sm text-(--color-text-secondary) transition hover:bg-(--color-primary-soft) disabled:cursor-not-allowed disabled:opacity-40"
      >
        היום
      </button>
      <div className="flex items-center gap-1">
        {/* RTL: ChevronRight = יום קודם (ימין), ChevronLeft = יום הבא (שמאל) - כמו ב-PeriodNavigator */}
        <button
          type="button"
          onClick={() => setSelectedDate(addDaysISO(selectedDate, -1))}
          className={dayNavBtnClass}
          aria-label="יום קודם"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
        <input
          type="date"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
          className="rounded-lg border border-(--color-border) bg-(--color-bg-surface) px-3 h-9 text-sm text-(--color-text-primary) outline-none transition focus:border-(--color-primary) focus:ring-2 focus:ring-(--color-primary-soft)"
        />
        <button
          type="button"
          onClick={() => setSelectedDate(addDaysISO(selectedDate, 1))}
          className={dayNavBtnClass}
          aria-label="יום הבא"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
      </div>
    </div>
  )

  const activeControls =
    activeView === 'daily' ? (
      dailyControls
    ) : activeView === 'weekly' ? (
      <PeriodNavigator
        label={weekly.label}
        onPrev={weekly.goPrev}
        onNext={weekly.goNext}
        onToday={weekly.goToday}
        isToday={weekly.isToday}
        todayLabel="השבוע"
      />
    ) : (
      <PeriodNavigator
        label={monthly.label}
        onPrev={monthly.goPrev}
        onNext={monthly.goNext}
        onToday={monthly.goToday}
        isToday={monthly.isToday}
        todayLabel="החודש"
      />
    )

  const renderContent = () => {
    if (activeView === 'daily') {
      return (
        <AttendanceView
          date={selectedDate}
          selectedSederId={effectiveSederId}
          attendanceQuery={attendanceQuery}
          onAddPair={(row) => openDetail(row, 'add')}
          onRowClick={(row) => openDetail(row)}
          onReportBonus={bonus.handleReportBonus}
          onRemoveBonus={bonus.handleRemoveBonus}
          focusAvreichId={
            pendingFocus && pendingFocus.date === selectedDate ? pendingFocus.avreichId : null
          }
          onFocusConsumed={clearPendingFocus}
        />
      )
    }
    if (activeView === 'weekly') {
      return (
        <AttendanceWeeklyView
          sederId={effectiveSederId}
          summaryQuery={weekly.summaryQuery}
          weekDates={weekly.weekDates}
          isExpanded={weekly.isExpanded}
          expandAll={weekly.expandAll}
          onToggleExpand={weekly.toggleExpand}
          onToggleExpandAll={weekly.toggleExpandAll}
          onFocusDaily={focusInDaily}
          onReportBonus={bonus.handleReportBonus}
          onRemoveBonus={bonus.handleRemoveBonus}
        />
      )
    }
    return (
      <AttendanceMonthlyView
        sederId={effectiveSederId}
        summaryQuery={monthly.summaryQuery}
        reportDate={monthly.from}
        onReportBonus={bonus.handleReportBonus}
        onRemoveBonus={bonus.handleRemoveBonus}
      />
    )
  }

  return (
    <>
      <section className="flex min-h-0 flex-1 flex-col gap-3 overflow-x-hidden">
        <AttendanceTopBar onExport={exportActions.handleExport} />

        {sedarimQuery.isLoading && (
          <p className="text-sm text-(--color-text-muted)">טוען סדרים...</p>
        )}

        {sedarimQuery.isError && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            שגיאה בטעינת הסדרים
          </div>
        )}

        {sedarimQuery.data && (
          <SederSelector
            sedarim={sedarimQuery.data}
            selectedId={effectiveSederId}
            onSelect={setSelectedSederId}
          />
        )}

        <div className="flex items-center justify-between gap-3 border-b border-(--color-border)">
          <div className="flex">
            {TAB_LABELS.map((tab) => {
              const isActive = tab.id === activeView
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveView(tab.id)}
                  className={`px-5 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none ${
                    isActive
                      ? 'border-b-2 border-(--color-primary) text-(--color-primary)'
                      : 'text-(--color-text-secondary) hover:text-(--color-text-primary)'
                  }`}
                >
                  {tab.label}
                </button>
              )
            })}
          </div>
          <div className="flex items-center pb-1">{activeControls}</div>
        </div>

        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">{renderContent()}</div>
      </section>

      {activeModal?.type === 'detail' && (
        <AttendanceRowDetailDrawer
          isOpen
          onClose={closeModal}
          row={activeRow}
          date={selectedDate}
          sederId={effectiveSederId!}
          seder={sederInfo}
          initialMode={activeModal.initialMode}
          isRefetching={attendanceQuery.isFetching}
        />
      )}

    </>
  )
}
