export const attendanceKeys = {
  all: ['attendance'] as const,
  list: (date: string, sederId: number | null) =>
    [...attendanceKeys.all, 'list', date, sederId] as const,
  summary: (sederId: number | null, from: string, to: string) =>
    [...attendanceKeys.all, 'summary', sederId, from, to] as const,
}
