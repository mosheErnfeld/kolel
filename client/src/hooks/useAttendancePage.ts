import { useCallback, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { sedarimQueries } from '../react-query/sedarim'
import { attendanceQueries } from '../react-query/attendance'
import { useReportBonusMutation, useRemoveBonusMutation } from '../react-query/bonus'
import { todayISO } from '../utils/time'
import type { AttendanceRow } from '../types/attendance.type'
import type { ReportBonusPayload, RemoveBonusPayload } from '../types/bonus.type'

type ActiveModal =
  | { type: 'detail'; avreichId: number; initialMode?: 'view' | 'add' }
  | null

/**
 * בקשת focus זמנית על אברך מסוים בטאב היומי, שמתבצעת בעקבות
 * קליק בטאב השבועי. הקליק מגדיר view=daily + selectedDate=<היום>
 * וכאן נשמר ה-avreichId שצריך לסקרול אליו ולסמן בטבעת לאחר טעינה.
 */
type PendingFocus = { avreichId: number; date: string } | null

export function useAttendancePage() {
  const [selectedDate, setSelectedDate] = useState(todayISO)
  const [selectedSederId, setSelectedSederId] = useState<number | null>(null)
  const [activeModal, setActiveModal] = useState<ActiveModal>(null)
  const [activeView, setActiveView] = useState<'daily' | 'weekly' | 'monthly'>('daily')
  const [pendingFocus, setPendingFocus] = useState<PendingFocus>(null)

  const sedarimQuery = useQuery(sedarimQueries.list())

  const reportBonusMutation = useReportBonusMutation()
  const removeBonusMutation = useRemoveBonusMutation()

  const effectiveSeder =
    (selectedSederId != null
      ? sedarimQuery.data?.find((s) => s.id === selectedSederId)
      : sedarimQuery.data?.find((s) => s.is_active)) ?? null

  const effectiveSederId = effectiveSeder?.id ?? null

  const attendanceQuery = useQuery(attendanceQueries.list(selectedDate, effectiveSederId))

  const activeRow =
    activeModal != null
      ? (attendanceQuery.data?.find((r) => r.avreich_id === activeModal.avreichId) ?? null)
      : null

  const sederInfo = effectiveSeder
    ? {
        name: effectiveSeder.name,
        start_time: effectiveSeder.start_time,
        end_time: effectiveSeder.end_time,
      }
    : undefined

  const openDetail = (row: AttendanceRow, initialMode?: 'view' | 'add') =>
    setActiveModal({ type: 'detail', avreichId: row.avreich_id, initialMode })

  // ניהול-האונס (מוטציות + reset) ירד ל-useDrawerEditor ברמת ה-drawer.
  // ה-drawer מנותק בסגירה (רינדור מותנה ב-AttendancePage), כך שאין צורך ב-reset כאן.
  const closeModal = () => {
    setActiveModal(null)
  }

  const handleReportBonus = (payload: ReportBonusPayload) => {
    reportBonusMutation.mutate(payload)
  }

  const handleRemoveBonus = (payload: RemoveBonusPayload) => {
    removeBonusMutation.mutate(payload)
  }

  /**
   * מעבר מהטאב השבועי ליומי + פוקוס (scroll + טבעת מתמשכת) על שורת אברך.
   * ה-highlight נשאר עד שהמשתמש מבצע פעולה מודעת (קליק על שורה, שינוי תאריך/טאב/סדר).
   */
  const focusInDaily = useCallback((avreichId: number, date: string) => {
    setSelectedDate(date)
    setActiveView('daily')
    setPendingFocus({ avreichId, date })
  }, [])

  const clearPendingFocus = useCallback(() => {
    setPendingFocus(null)
  }, [])

  // עטיפות ל-setters שנחשפים ל-UI — כל פעולה מודעת של המשתמש (שינוי תאריך, טאב, סדר)
  // מנקה את ה-pendingFocus, כך שה-highlight המתמשך נעלם. focusInDaily משתמש ב-setters
  // הגולמיים פנימית — הוא מציב את pendingFocus באותה batch ולכן לא נדרס.
  const setSelectedDateClearingFocus = useCallback((dateOrUpdater: string | ((cur: string) => string)) => {
    setSelectedDate(dateOrUpdater)
    setPendingFocus(null)
  }, [])

  const setActiveViewClearingFocus = useCallback((view: 'daily' | 'weekly' | 'monthly') => {
    setActiveView(view)
    setPendingFocus(null)
  }, [])

  const setSelectedSederIdClearingFocus = useCallback(
    (idOrUpdater: number | null | ((cur: number | null) => number | null)) => {
      setSelectedSederId(idOrUpdater)
      setPendingFocus(null)
    },
    [],
  )

  const handleExport = () => {
    const sederName = effectiveSeder?.name ?? 'לא נבחר סדר'

    alert(`ייצוא לאקסל — סדר: ${sederName}`)

    // TODO: ייצוא בפועל לאקסל.
    // נתונים זמינים כאן בעת הייצוא:
    //   - sederName            -> שם הסדר (לשם קובץ / לכותרת)
    //   - effectiveSederId     -> מזהה הסדר
    //   - activeView           -> 'daily' | 'weekly' | 'monthly' (לבחירת לוגיקת הייצוא)
    //   - selectedDate         -> תאריך נבחר (לתצוגה היומית)
    //   - attendanceQuery.data -> שורות נוכחות יומיות
    // לתצוגות weekly/monthly הנתונים יושבים ב-AttendancePage (weekly.summaryQuery / monthly.summaryQuery),
    // אז אם נרצה לרכז את הלוגיקה כאן יש להעביר אותם פנימה, או להחזיק את handleExport ב-AttendancePage.
    //
    // הפרויקט כבר כולל SheetJS (xlsx) — ראה client/src/lib/excel/parseExcelFile.ts.
    // הצעת מבנה עתידי: client/src/lib/excel/exportAttendance.ts עם:
    //   exportDailyAttendance({ sederName, date, rows })
    //   exportWeeklyAttendance({ sederName, summary, weekDates })
    //   exportMonthlyAttendance({ sederName, summary })
  }

  return {
    selectedDate,
    setSelectedDate: setSelectedDateClearingFocus,
    setSelectedSederId: setSelectedSederIdClearingFocus,
    sedarimQuery,
    effectiveSederId,
    attendanceQuery,
    activeModal,
    activeRow,
    sederInfo,
    activeView,
    setActiveView: setActiveViewClearingFocus,
    pendingFocus,
    focusInDaily,
    clearPendingFocus,
    openDetail,
    closeModal,
    bonus: {
      handleReportBonus,
      handleRemoveBonus,
    },
    exportActions: {
      handleExport,
      // לעתיד: isExporting, exportError
    },
  }
}
