import { queryOptions, keepPreviousData } from '@tanstack/react-query'
import { getCalendarDays, getPatterns, getPeriods } from '../../api/calendarApi'
import { calendarKeys } from './calendar.keys'

export const calendarQueries = {
  days: (from: string, to: string) =>
    queryOptions({
      queryKey: calendarKeys.days(from, to),
      queryFn: () => getCalendarDays(from, to),
      enabled: !!from && !!to,
      placeholderData: keepPreviousData,
    }),
  periods: () =>
    queryOptions({
      queryKey: calendarKeys.periods(),
      queryFn: getPeriods,
    }),
  patterns: (options?: { enabled?: boolean }) =>
    queryOptions({
      queryKey: calendarKeys.patterns(),
      queryFn: getPatterns,
      enabled: options?.enabled ?? true,
    }),
}
