import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  createSeder,
  updateSeder,
  deleteSeder,
  upsertSederPolicy,
  assignAvreich,
  unassignAvreich,
  updateAssignment,
  reactivateAvreich,
} from '../../api/sedarimApi'
import { sedarimKeys } from './sedarim.keys'
import { attendanceKeys } from '../attendance/attendance.keys'
import { useInvalidateCalendar } from '../calendar'
import type {
  CreateSederPayload,
  UpdateSederPayload,
  UpsertSederPolicyPayload,
  SederDetail,
  AssignAvreichPayload,
  AssignAvreichResponse,
  UnassignAvreichResponse,
  UpdateAssignmentPayload,
  UpdateAssignmentResponse,
  ReactivateAvreichPayload,
} from '../../types/seder.type'
import type { ApiError } from '../../api/apiError'

type UpdateSederVars = { id: number; payload: UpdateSederPayload }
type UpdatePolicyVars = { sederId: number; payload: UpsertSederPolicyPayload }
type AssignVars = { sederId: number; payload: AssignAvreichPayload }
type UnassignVars = { sederId: number; avreichId: number; validTo?: string }
type UpdateAssignmentVars = { sederId: number; assignmentId: number; payload: UpdateAssignmentPayload }
type ReactivateVars = { sederId: number; avreichId: number; payload?: ReactivateAvreichPayload }

export function useCreateSederMutation() {
  const queryClient = useQueryClient()
  const invalidateCalendar = useInvalidateCalendar()

  return useMutation<SederDetail, ApiError, CreateSederPayload>({
    mutationFn: createSeder,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: sedarimKeys.all })
      await invalidateCalendar()
    },
  })
}

export function useUpdateSederMutation() {
  const queryClient = useQueryClient()
  const invalidateCalendar = useInvalidateCalendar()

  return useMutation<SederDetail, ApiError, UpdateSederVars>({
    mutationFn: ({ id, payload }) => updateSeder(id, payload),
    onSuccess: async (_data, { id }) => {
      await queryClient.invalidateQueries({ queryKey: sedarimKeys.list() })
      await queryClient.invalidateQueries({ queryKey: sedarimKeys.detail(id) })
      await invalidateCalendar()
    },
  })
}

export function useDeleteSederMutation() {
  const queryClient = useQueryClient()
  const invalidateCalendar = useInvalidateCalendar()

  return useMutation<void, ApiError, number>({
    mutationFn: deleteSeder,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: sedarimKeys.all })
      await invalidateCalendar()
    },
  })
}

export function useUpdateSederPolicyMutation() {
  const queryClient = useQueryClient()

  return useMutation<SederDetail, ApiError, UpdatePolicyVars>({
    mutationFn: ({ sederId, payload }) => upsertSederPolicy(sederId, payload),
    onSuccess: async (_data, { sederId }) => {
      await queryClient.invalidateQueries({ queryKey: sedarimKeys.detail(sederId) })
    },
  })
}

export function useAssignAvreichMutation() {
  const queryClient = useQueryClient()

  return useMutation<AssignAvreichResponse, ApiError, AssignVars>({
    mutationFn: ({ sederId, payload }) => assignAvreich(sederId, payload),
    onSuccess: async (_data, { sederId }) => {
      await queryClient.invalidateQueries({ queryKey: sedarimKeys.list() })
      await queryClient.invalidateQueries({ queryKey: sedarimKeys.avreichimBase(sederId) })
      await queryClient.invalidateQueries({ queryKey: attendanceKeys.all })
    },
  })
}

export function useUnassignAvreichMutation() {
  const queryClient = useQueryClient()

  return useMutation<UnassignAvreichResponse, ApiError, UnassignVars>({
    mutationFn: ({ sederId, avreichId, validTo }) =>
      unassignAvreich(sederId, avreichId, validTo ? { valid_to: validTo } : undefined),
    onSuccess: async (_data, { sederId }) => {
      await queryClient.invalidateQueries({ queryKey: sedarimKeys.list() })
      await queryClient.invalidateQueries({ queryKey: sedarimKeys.avreichimBase(sederId) })
      await queryClient.invalidateQueries({ queryKey: attendanceKeys.all })
    },
  })
}

export function useUpdateAssignmentMutation() {
  const queryClient = useQueryClient()

  return useMutation<UpdateAssignmentResponse, ApiError, UpdateAssignmentVars>({
    mutationFn: ({ sederId, assignmentId, payload }) =>
      updateAssignment(sederId, assignmentId, payload),
    onSuccess: async (_data, { sederId }) => {
      await queryClient.invalidateQueries({ queryKey: sedarimKeys.avreichimBase(sederId) })
      await queryClient.invalidateQueries({ queryKey: attendanceKeys.all })
    },
  })
}

export function useReactivateAssignmentMutation() {
  const queryClient = useQueryClient()

  return useMutation<AssignAvreichResponse, ApiError, ReactivateVars>({
    mutationFn: ({ sederId, avreichId, payload }) =>
      reactivateAvreich(sederId, avreichId, payload),
    onSuccess: async (_data, { sederId }) => {
      await queryClient.invalidateQueries({ queryKey: sedarimKeys.list() })
      await queryClient.invalidateQueries({ queryKey: sedarimKeys.avreichimBase(sederId) })
      await queryClient.invalidateQueries({ queryKey: attendanceKeys.all })
    },
  })
}
