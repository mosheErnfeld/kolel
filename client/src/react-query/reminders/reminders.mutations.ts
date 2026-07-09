import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  updateStream,
  createScheduleEntry,
  updateScheduleEntry,
  deleteScheduleEntry,
} from '../../api/remindersApi'
import { remindersKeys } from './reminders.keys'
import type {
  ReminderStream,
  ReminderScheduleEntry,
  UpdateStreamPayload,
  CreateScheduleEntryPayload,
  UpdateScheduleEntryPayload,
} from '../../types/reminder.type'
import type { ApiError } from '../../api/apiError'

type UpdateStreamVars = { id: number; payload: UpdateStreamPayload }
type CreateScheduleEntryVars = { streamId: number; payload: CreateScheduleEntryPayload }
type UpdateScheduleEntryVars = {
  streamId: number
  scheduleId: number
  payload: UpdateScheduleEntryPayload
}
type DeleteScheduleEntryVars = { streamId: number; scheduleId: number }

export function useUpdateStreamMutation() {
  const queryClient = useQueryClient()

  return useMutation<ReminderStream, ApiError, UpdateStreamVars>({
    mutationFn: ({ id, payload }) => updateStream(id, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: remindersKeys.all })
    },
  })
}

export function useCreateScheduleEntryMutation() {
  const queryClient = useQueryClient()

  return useMutation<ReminderScheduleEntry, ApiError, CreateScheduleEntryVars>({
    mutationFn: ({ streamId, payload }) => createScheduleEntry(streamId, payload),
    onSuccess: async (_data, { streamId }) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: remindersKeys.all }),
        queryClient.invalidateQueries({ queryKey: remindersKeys.schedule(streamId) }),
      ])
    },
  })
}

export function useUpdateScheduleEntryMutation() {
  const queryClient = useQueryClient()

  return useMutation<ReminderScheduleEntry, ApiError, UpdateScheduleEntryVars>({
    mutationFn: ({ streamId, scheduleId, payload }) =>
      updateScheduleEntry(streamId, scheduleId, payload),
    onSuccess: async (_data, { streamId }) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: remindersKeys.all }),
        queryClient.invalidateQueries({ queryKey: remindersKeys.schedule(streamId) }),
      ])
    },
  })
}

export function useDeleteScheduleEntryMutation() {
  const queryClient = useQueryClient()

  return useMutation<void, ApiError, DeleteScheduleEntryVars>({
    mutationFn: ({ streamId, scheduleId }) => deleteScheduleEntry(streamId, scheduleId),
    onSuccess: async (_data, { streamId }) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: remindersKeys.all }),
        queryClient.invalidateQueries({ queryKey: remindersKeys.schedule(streamId) }),
      ])
    },
  })
}
