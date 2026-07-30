export const calendarKeys = {
  all: ['calendar'] as const,
  days: (from: string, to: string) =>
    [...calendarKeys.all, 'days', from, to] as const,
  periods: () => [...calendarKeys.all, 'periods'] as const,
  patterns: () => [...calendarKeys.all, 'patterns'] as const,
}
