import { useCallback, useMemo, useState } from 'react'
import type { AttendanceRow } from '../types/attendance.type'
import { computeDaySummary, needsHandling, type DaySummary } from '../utils/attendanceHelpers'

type UseAttendanceDayViewParams = {
  /** הסדר הנבחר - שינויו מאפס את הסינון (הקשר חדש). */
  selectedSederId: number | null
  /** התאריך הנבחר - שינויו מאפס את הסינון (הקשר חדש). */
  date: string
  /** avreich_id מ-click-through - הגעתו מבטלת את הסינון כדי שהשורה תהיה גלויה. */
  focusAvreichId?: number | null
}

type UseAttendanceDayViewResult = {
  summary: DaySummary
  visibleData: AttendanceRow[]
  showOnlyNeedsHandling: boolean
  toggleNeedsHandlingFilter: () => void
}

/**
 * מקור אמת יחיד למצב הטאב היומי: סיכום היום + השורות המוצגות בטבלה.
 * הסינון ("דורש טיפול") מבוטל בכל החלפת הקשר (סדר/תאריך) או ניווט ממוקד
 * (click-through) - כלל אחיד: כל מעבר מתחיל ללא סינון.
 */
export function useAttendanceDayView(
  rows: AttendanceRow[],
  { selectedSederId, date, focusAvreichId }: UseAttendanceDayViewParams,
): UseAttendanceDayViewResult {
  const [showOnlyNeedsHandling, setShowOnlyNeedsHandling] = useState(false)

  // איפוס הסינון בכל החלפת הקשר (סדר/תאריך) או בהגעת focus מ-click-through.
  // מבוצע בזמן רנדר (ולא ב-useEffect) לפי הדפוס המומלץ של React לאיפוס state
  // עקב שינוי prop - נמנע מ-cascading renders של setState בתוך effect.
  const [prevCtx, setPrevCtx] = useState({ selectedSederId, date, focusAvreichId })
  if (
    prevCtx.selectedSederId !== selectedSederId ||
    prevCtx.date !== date ||
    prevCtx.focusAvreichId !== focusAvreichId
  ) {
    const contextChanged = prevCtx.selectedSederId !== selectedSederId || prevCtx.date !== date
    const focusArrived = focusAvreichId != null && prevCtx.focusAvreichId !== focusAvreichId
    setPrevCtx({ selectedSederId, date, focusAvreichId })
    if (contextChanged || focusArrived) setShowOnlyNeedsHandling(false)
  }

  const summary = useMemo(() => computeDaySummary(rows), [rows])

  // הספירות (summary) תמיד על הדאטה המלא; רק התצוגה מסוננת.
  const visibleData = useMemo(
    () => (showOnlyNeedsHandling ? rows.filter(needsHandling) : rows),
    [rows, showOnlyNeedsHandling],
  )

  const toggleNeedsHandlingFilter = useCallback(() => {
    setShowOnlyNeedsHandling((prev) => !prev)
  }, [])

  return { summary, visibleData, showOnlyNeedsHandling, toggleNeedsHandlingFilter }
}
