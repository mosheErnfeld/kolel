import axiosClient from './axiosClient'
import type {
  CalendarDay,
  CalendarDaysResponse,
  CalendarPeriod,
  CreatePatternPayload,
  CreatePeriodPayload,
  SederPatternGroup,
  SederPatternRow,
  UpdateDayPayload,
  UpdatePatternDaysPayload,
  UpdatePeriodPayload,
} from '../types/calendar.type'

export async function getCalendarDays(
  from: string,
  to: string,
): Promise<CalendarDaysResponse> {
  const { data } = await axiosClient.get<CalendarDaysResponse>('/calendar/days', {
    params: { from, to },
  })
  return data
}

export async function getPeriods(): Promise<CalendarPeriod[]> {
  const { data } = await axiosClient.get<CalendarPeriod[]>('/calendar/periods')
  return data
}

export async function createPeriod(
  payload: CreatePeriodPayload,
): Promise<CalendarPeriod> {
  const { data } = await axiosClient.post<CalendarPeriod>('/calendar/periods', payload)
  return data
}

export async function updatePeriod(
  id: number,
  payload: UpdatePeriodPayload,
): Promise<CalendarPeriod> {
  const { data } = await axiosClient.put<CalendarPeriod>(
    `/calendar/periods/${id}`,
    payload,
  )
  return data
}

export async function deletePeriod(id: number): Promise<void> {
  await axiosClient.delete(`/calendar/periods/${id}`)
}

export async function updateDay(
  date: string,
  payload: UpdateDayPayload,
): Promise<CalendarDay> {
  const { data } = await axiosClient.put<CalendarDay>(`/calendar/days/${date}`, payload)
  return data
}

export async function clearDay(date: string): Promise<void> {
  await axiosClient.delete(`/calendar/days/${date}`)
}

export async function getPatterns(
  includeInactive: boolean,
): Promise<SederPatternGroup[]> {
  const { data } = await axiosClient.get<SederPatternGroup[]>(
    '/calendar/patterns',
    {
      params: includeInactive ? { include_inactive: 'true' } : undefined,
    },
  )
  return data
}

export async function createPattern(
  payload: CreatePatternPayload,
): Promise<SederPatternRow> {
  const { data } = await axiosClient.post<SederPatternRow>(
    '/calendar/patterns',
    payload,
  )
  return data
}

export async function updatePatternDays(
  id: number,
  payload: UpdatePatternDaysPayload,
): Promise<SederPatternRow> {
  const { data } = await axiosClient.put<SederPatternRow>(
    `/calendar/patterns/${id}`,
    payload,
  )
  return data
}

export async function deletePattern(id: number): Promise<void> {
  await axiosClient.delete(`/calendar/patterns/${id}`)
}
