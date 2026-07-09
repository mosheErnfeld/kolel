import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  bulkCreateAvreichim,
  cancelActivation,
  cancelDeactivation,
  createAvreich,
  deactivateAvreich,
  reactivateAvreich,
  updateAvreich,
} from '../../api/avreichimApi'
import { avreichimKeys } from './avreichim.keys'
import { sedarimKeys } from '../sedarim/sedarim.keys'
import { attendanceKeys } from '../attendance/attendance.keys'
import type {
  BulkCreateAvreichimPayload,
  BulkImportResult,
  CancelActivationResult,
  CancelDeactivationResult,
  CreateAvreichPayload,
  DeactivateAvreichPayload,
  DeactivateAvreichResult,
  ReactivateAvreichPayload,
  ReactivateAvreichResult,
  UpdateAvreichPayload,
} from '../../types/avreich.type'
import type { ApiError } from '../../api/apiError'

export function useCreateAvreichMutation() {
  const queryClient = useQueryClient()

  return useMutation<unknown, ApiError, CreateAvreichPayload>({
    mutationFn: createAvreich,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: avreichimKeys.all })
    },
  })
}

export function useDeactivateAvreichMutation() {
  const queryClient = useQueryClient()

  return useMutation<
    DeactivateAvreichResult,
    ApiError,
    { id: number; payload?: DeactivateAvreichPayload }
  >({
    mutationFn: ({ id, payload }) => deactivateAvreich(id, payload),
    onSuccess: async (_data, { id }) => {
      await queryClient.invalidateQueries({ queryKey: avreichimKeys.all })
      await queryClient.invalidateQueries({ queryKey: avreichimKeys.detail(String(id)) })
      await queryClient.invalidateQueries({ queryKey: sedarimKeys.all })
      await queryClient.invalidateQueries({ queryKey: attendanceKeys.all })
    },
  })
}

export function useReactivateAvreichMutation() {
  const queryClient = useQueryClient()

  return useMutation<
    ReactivateAvreichResult,
    ApiError,
    { id: number; payload?: ReactivateAvreichPayload }
  >({
    mutationFn: ({ id, payload }) => reactivateAvreich(id, payload),
    onSuccess: async (_data, { id }) => {
      await queryClient.invalidateQueries({ queryKey: avreichimKeys.all })
      await queryClient.invalidateQueries({ queryKey: avreichimKeys.detail(String(id)) })
      await queryClient.invalidateQueries({ queryKey: sedarimKeys.all })
      await queryClient.invalidateQueries({ queryKey: attendanceKeys.all })
    },
  })
}

export function useCancelDeactivationMutation() {
  const queryClient = useQueryClient()

  return useMutation<CancelDeactivationResult, ApiError, { id: number }>({
    mutationFn: ({ id }) => cancelDeactivation(id),
    onSuccess: async (_data, { id }) => {
      await queryClient.invalidateQueries({ queryKey: avreichimKeys.all })
      await queryClient.invalidateQueries({ queryKey: avreichimKeys.detail(String(id)) })
      await queryClient.invalidateQueries({ queryKey: sedarimKeys.all })
      await queryClient.invalidateQueries({ queryKey: attendanceKeys.all })
    },
  })
}

export function useCancelActivationMutation() {
  const queryClient = useQueryClient()

  return useMutation<CancelActivationResult, ApiError, { id: number }>({
    mutationFn: ({ id }) => cancelActivation(id),
    onSuccess: async (_data, { id }) => {
      await queryClient.invalidateQueries({ queryKey: avreichimKeys.all })
      await queryClient.invalidateQueries({ queryKey: avreichimKeys.detail(String(id)) })
    },
  })
}

export function useUpdateAvreichMutation() {
  const queryClient = useQueryClient()

  return useMutation<unknown, ApiError, { id: number; payload: UpdateAvreichPayload }>({
    mutationFn: ({ id, payload }) => updateAvreich(id, payload),
    onSuccess: async (_data, { id }) => {
      await queryClient.invalidateQueries({ queryKey: avreichimKeys.all })
      await queryClient.invalidateQueries({ queryKey: avreichimKeys.detail(String(id)) })
    },
  })
}

export function useBulkCreateAvreichimMutation() {
  const queryClient = useQueryClient()

  return useMutation<BulkImportResult, ApiError, BulkCreateAvreichimPayload>({
    mutationFn: bulkCreateAvreichim,
    onSuccess: async (result) => {
      if (result.inserted > 0) {
        await queryClient.invalidateQueries({ queryKey: avreichimKeys.all })
      }
    },
  })
}
