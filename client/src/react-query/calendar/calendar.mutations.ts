import { useCallback } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  createPeriod,
  updatePeriod,
  deletePeriod,
  updateDay,
  clearDay,
  createPattern,
  updatePatternDays,
  deletePattern,
} from '../../api/calendarApi'
import { calendarKeys } from './calendar.keys'
import type {
  CalendarDay,
  CalendarPeriod,
  CreatePatternPayload,
  CreatePeriodPayload,
  SederPatternRow,
  UpdateDayPayload,
  UpdatePatternDaysPayload,
  UpdatePeriodPayload,
} from '../../types/calendar.type'
import type { ApiError } from '../../api/apiError'

type UpdatePeriodVars = { id: number; payload: UpdatePeriodPayload }
type UpdateDayVars = { date: string; payload: UpdateDayPayload }
type UpdatePatternDaysVars = { id: number; payload: UpdatePatternDaysPayload }

export function useInvalidateCalendar() {
  const queryClient = useQueryClient()
  return useCallback(
    () => queryClient.invalidateQueries({ queryKey: calendarKeys.all }),
    [queryClient],
  )
}

export function useCreatePeriodMutation() {
  const queryClient = useQueryClient()

  return useMutation<CalendarPeriod, ApiError, CreatePeriodPayload>({
    mutationFn: createPeriod,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: calendarKeys.all })
    },
  })
}

export function useUpdatePeriodMutation() {
  const queryClient = useQueryClient()

  return useMutation<CalendarPeriod, ApiError, UpdatePeriodVars>({
    mutationFn: ({ id, payload }) => updatePeriod(id, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: calendarKeys.all })
    },
  })
}

export function useDeletePeriodMutation() {
  const queryClient = useQueryClient()

  return useMutation<void, ApiError, number>({
    mutationFn: deletePeriod,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: calendarKeys.all })
    },
  })
}

export function useUpdateDayMutation() {
  const queryClient = useQueryClient()

  return useMutation<CalendarDay, ApiError, UpdateDayVars>({
    mutationFn: ({ date, payload }) => updateDay(date, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: calendarKeys.all })
    },
  })
}

export function useClearDayMutation() {
  const queryClient = useQueryClient()

  return useMutation<void, ApiError, string>({
    mutationFn: clearDay,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: calendarKeys.all })
    },
  })
}

export function useCreatePatternMutation() {
  const queryClient = useQueryClient()

  return useMutation<SederPatternRow, ApiError, CreatePatternPayload>({
    mutationFn: createPattern,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: calendarKeys.all })
    },
  })
}

export function useUpdatePatternDaysMutation() {
  const queryClient = useQueryClient()

  return useMutation<SederPatternRow, ApiError, UpdatePatternDaysVars>({
    mutationFn: ({ id, payload }) => updatePatternDays(id, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: calendarKeys.all })
    },
  })
}

export function useDeletePatternMutation() {
  const queryClient = useQueryClient()

  return useMutation<void, ApiError, number>({
    mutationFn: deletePattern,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: calendarKeys.all })
    },
  })
}
