import { queryOptions, keepPreviousData } from '@tanstack/react-query'
import { getAttendance, getAttendanceSummary } from '../../api/attendanceApi'
import { attendanceKeys } from './attendance.keys'

export const attendanceQueries = {
  list: (date: string, sederId: number | null) =>
    queryOptions({
      queryKey: attendanceKeys.list(date, sederId),
      queryFn: () => getAttendance(date, sederId!),
      enabled: !!date && sederId != null,
      placeholderData: keepPreviousData,
    }),
  summary: (sederId: number | null, from: string, to: string) =>
    queryOptions({
      queryKey: attendanceKeys.summary(sederId, from, to),
      queryFn: () => getAttendanceSummary(sederId!, from, to),
      enabled: sederId != null && !!from && !!to,
      placeholderData: keepPreviousData,
    }),
}
