import { useCallback } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  addAttendancePair,
  updateAttendancePair,
  deleteAttendancePair,
  reportOnes,
  updateOnes,
  deleteOnes,
  getAttendanceExport,
} from '../../api/attendanceApi'
import { attendanceKeys } from './attendance.keys'
import type {
  AddAttendancePairPayload,
  UpdateAttendancePairPayload,
  ReportOnesPayload,
  UpdateOnesPayload,
  AttendanceExportResponse,
} from '../../types/attendance.type'
import type { ApiError } from '../../api/apiError'

export function useInvalidateAttendance() {
  const queryClient = useQueryClient()
  return useCallback(
    () => queryClient.invalidateQueries({ queryKey: attendanceKeys.all }),
    [queryClient],
  )
}

export function useAddAttendancePairMutation() {
  const queryClient = useQueryClient()

  return useMutation<{ session_id: number }, ApiError, AddAttendancePairPayload>({
    mutationFn: addAttendancePair,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: attendanceKeys.all })
    },
  })
}

type UpdatePairArgs = {
  entryId: number
  payload: UpdateAttendancePairPayload
}

export function useUpdateAttendancePairMutation() {
  const queryClient = useQueryClient()

  return useMutation<{ session_id: number }, ApiError, UpdatePairArgs>({
    mutationFn: ({ entryId, payload }) => updateAttendancePair(entryId, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: attendanceKeys.all })
    },
  })
}

export function useDeleteAttendancePairMutation() {
  const queryClient = useQueryClient()

  return useMutation<void, ApiError, number>({
    mutationFn: deleteAttendancePair,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: attendanceKeys.all })
    },
  })
}

export function useReportOnesMutation() {
  const queryClient = useQueryClient()

  return useMutation<{ id: number }, ApiError, ReportOnesPayload>({
    mutationFn: reportOnes,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: attendanceKeys.all })
    },
  })
}

type UpdateOnesArgs = {
  id: number
  patch: UpdateOnesPayload
}

export function useUpdateOnesMutation() {
  const queryClient = useQueryClient()

  return useMutation<void, ApiError, UpdateOnesArgs>({
    mutationFn: ({ id, patch }) => updateOnes(id, patch),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: attendanceKeys.all })
    },
  })
}

export function useDeleteOnesMutation() {
  const queryClient = useQueryClient()

  return useMutation<void, ApiError, number>({
    mutationFn: deleteOnes,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: attendanceKeys.all })
    },
  })
}

type ExportArgs = {
  sederId: number
  from: string
  to: string
}

/** ייצוא דוח נוכחות - פעולה חד-פעמית; אין invalidation (רק שליפה + הורדת קובץ בצד הקורא). */
export function useExportAttendanceMutation() {
  return useMutation<AttendanceExportResponse, ApiError, ExportArgs>({
    mutationFn: ({ sederId, from, to }) => getAttendanceExport(sederId, from, to),
  })
}
