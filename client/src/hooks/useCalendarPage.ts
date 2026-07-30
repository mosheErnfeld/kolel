import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { calendarQueries } from '../react-query/calendar'
import { sedarimQueries } from '../react-query/sedarim'
import type { SederMetaMap } from '../types/calendar.type'
import { getMonthRange, todayISO, formatMonthHeLabel } from '../utils/time'
import {
  buildMonthWeeks,
  derivePeriodSegments,
  shiftMonth,
} from '../utils/calendarHelpers'

export function useCalendarPage() {
  const [monthAnchor, setMonthAnchor] = useState(() => todayISO().slice(0, 7))

  const { from, to } = useMemo(
    () => getMonthRange(`${monthAnchor}-01`),
    [monthAnchor],
  )

  const monthLabel = useMemo(
    () => formatMonthHeLabel(`${monthAnchor}-01`),
    [monthAnchor],
  )

  const daysQuery = useQuery(calendarQueries.days(from, to))
  const sedarimQuery = useQuery(sedarimQueries.list())

  const days = useMemo(
    () => daysQuery.data?.days ?? [],
    [daysQuery.data?.days],
  )

  const sederMap: SederMetaMap = useMemo(() => {
    const active = (sedarimQuery.data ?? []).filter((s) => s.is_active === 1)
    return new Map(
      active.map(
        (s, i) =>
          [
            s.id,
            {
              name: s.name,
              colorIndex: i,
              start_time: s.start_time,
              end_time: s.end_time,
            },
          ] as const,
      ),
    )
  }, [sedarimQuery.data])

  const weeks = useMemo(
    () => buildMonthWeeks(days, monthAnchor),
    [days, monthAnchor],
  )

  const periodSegments = useMemo(() => derivePeriodSegments(days), [days])

  return {
    monthAnchor,
    monthLabel,
    from,
    to,
    days,
    weeks,
    periodSegments,
    daysQuery,
    sedarimQuery,
    sederMap,
    goPrevMonth: () => setMonthAnchor((a) => shiftMonth(a, -1)),
    goNextMonth: () => setMonthAnchor((a) => shiftMonth(a, 1)),
    goToday: () => setMonthAnchor(todayISO().slice(0, 7)),
    goToMonth: (dateISO: string) => setMonthAnchor(dateISO.slice(0, 7)),
  }
}
