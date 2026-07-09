import { useCallback, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { attendanceQueries } from '../react-query/attendance'
import { getMonthRange, formatMonthHeLabel, todayISO } from '../utils/time'

export function useAttendanceMonthly(sederId: number | null) {
  const [monthAnchor, setMonthAnchor] = useState(() => todayISO())

  const { from, to } = useMemo(() => getMonthRange(monthAnchor), [monthAnchor])

  const label = useMemo(() => formatMonthHeLabel(monthAnchor), [monthAnchor])

  const isToday = useMemo(() => {
    const today = todayISO()
    return from <= today && today <= to
  }, [from, to])

  const goPrev = useCallback(() => {
    setMonthAnchor((cur) => {
      // לוקחים את ה-from של החודש הנוכחי ומחסירים יום אחד = חודש קודם
      const { from: curFrom } = getMonthRange(cur)
      const d = new Date(`${curFrom}T12:00:00Z`)
      d.setUTCDate(d.getUTCDate() - 1)
      return d.toISOString().slice(0, 10)
    })
  }, [])

  const goNext = useCallback(() => {
    setMonthAnchor((cur) => {
      // לוקחים את ה-to של החודש הנוכחי ומוסיפים יום אחד = חודש הבא
      const { to: curTo } = getMonthRange(cur)
      const d = new Date(`${curTo}T12:00:00Z`)
      d.setUTCDate(d.getUTCDate() + 1)
      return d.toISOString().slice(0, 10)
    })
  }, [])

  const goToday = useCallback(() => {
    setMonthAnchor(todayISO())
  }, [])

  const summaryQuery = useQuery(attendanceQueries.summary(sederId, from, to))

  return { summaryQuery, from, to, label, isToday, goPrev, goNext, goToday }
}
