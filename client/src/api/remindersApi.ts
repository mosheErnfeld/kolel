import axiosClient from './axiosClient'
import type {
  ReminderStream,
  ReminderScheduleEntry,
  ScheduleListResponse,
  UpdateStreamPayload,
  CreateScheduleEntryPayload,
  UpdateScheduleEntryPayload,
} from '../types/reminder.type'

export async function listStreams(): Promise<ReminderStream[]> {
  const { data } = await axiosClient.get<ReminderStream[]>('/reminders/streams')
  return data
}

export async function updateStream(
  id: number,
  payload: UpdateStreamPayload,
): Promise<ReminderStream> {
  const { data } = await axiosClient.put<ReminderStream>(`/reminders/streams/${id}`, payload)
  return data
}

export async function listSchedule(streamId: number): Promise<ScheduleListResponse> {
  const { data } = await axiosClient.get<ScheduleListResponse>(
    `/reminders/streams/${streamId}/schedule`,
  )
  return data
}

export async function createScheduleEntry(
  streamId: number,
  payload: CreateScheduleEntryPayload,
): Promise<ReminderScheduleEntry> {
  const { data } = await axiosClient.post<ReminderScheduleEntry>(
    `/reminders/streams/${streamId}/schedule`,
    payload,
  )
  return data
}

export async function updateScheduleEntry(
  streamId: number,
  scheduleId: number,
  payload: UpdateScheduleEntryPayload,
): Promise<ReminderScheduleEntry> {
  const { data } = await axiosClient.put<ReminderScheduleEntry>(
    `/reminders/streams/${streamId}/schedule/${scheduleId}`,
    payload,
  )
  return data
}

export async function deleteScheduleEntry(
  streamId: number,
  scheduleId: number,
): Promise<void> {
  await axiosClient.delete(`/reminders/streams/${streamId}/schedule/${scheduleId}`)
}
