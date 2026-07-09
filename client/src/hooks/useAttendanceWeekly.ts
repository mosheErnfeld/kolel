import { useCallback, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { attendanceQueries } from '../react-query/attendance'
import { getWeekDates, getWeekStart, formatWeekLabel, todayISO } from '../utils/time'
import { useCollapsibleRows } from './useCollapsibleRows'

/**
 * Hook לטבלת הנוכחות השבועית.
 *
 * אחראי על:
 * - חישוב תאריכי השבוע (ראשון..שבת) סביב `weekAnchor`.
 * - ניווט שבוע ◀ ▶ ו"השבוע".
 * - שאילתת summary לטווח השבוע.
 * - state של הרחבת שורות פר אברך (דרך `useCollapsibleRows<number>`).
 *   ה-state מתאפס אוטומטית כשהסדר משתנה — אחרת אברך שהיה פתוח בסדר אחד
 *   נשאר "פתוח" כשעוברים לסדר אחר אבל מציג בונוסים אחרים (כי
 *   bonuses_catalog ודיווחי per_seder תלויי-סדר).
 */
export function useAttendanceWeekly(sederId: number | null) {
  const [weekAnchor, setWeekAnchor] = useState(() => getWeekStart(todayISO()))

  const collapsible = useCollapsibleRows<number>()

  // איפוס מצב ההרחבה במעבר בין סדרים — pattern רשמי של React לאיפוס
  // state בעקבות prop change. setState קונדישנלי במהלך render הוא חוקי
  // (לא יוצר loop כי prevSederId מתעדכן באותה batch).
  // ref: https://react.dev/learn/you-might-not-need-an-effect#resetting-all-state-when-a-prop-changes
  const [prevSederId, setPrevSederId] = useState(sederId)
  if (prevSederId !== sederId) {
    setPrevSederId(sederId)
    collapsible.collapseAll()
  }

  const weekDates = useMemo(() => getWeekDates(weekAnchor), [weekAnchor])
  const from = weekDates[0]
  const to = weekDates[6]

  const label = useMemo(() => formatWeekLabel(from, to), [from, to])

  const isToday = useMemo(() => {
    const today = todayISO()
    return from <= today && today <= to
  }, [from, to])

  const goPrev = useCallback(() => {
    setWeekAnchor((cur) => {
      const d = new Date(`${cur}T12:00:00Z`)
      d.setUTCDate(d.getUTCDate() - 7)
      return d.toISOString().slice(0, 10)
    })
  }, [])

  const goNext = useCallback(() => {
    setWeekAnchor((cur) => {
      const d = new Date(`${cur}T12:00:00Z`)
      d.setUTCDate(d.getUTCDate() + 7)
      return d.toISOString().slice(0, 10)
    })
  }, [])

  const goToday = useCallback(() => {
    setWeekAnchor(getWeekStart(todayISO()))
  }, [])

  const summaryQuery = useQuery(attendanceQueries.summary(sederId, from, to))

  return {
    summaryQuery,
    weekDates,
    from,
    to,
    label,
    isToday,
    goPrev,
    goNext,
    goToday,
    // expansion API — מוצא מ-useCollapsibleRows, מותאם לטבלה
    isExpanded: collapsible.isExpanded,
    toggleExpand: collapsible.toggle,
    toggleExpandAll: collapsible.toggleAll,
    expandAll: collapsible.expandAll,
  }
}
