import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  createAuthorizedPhone,
  updateAuthorizedPhone,
  createGrant,
  updateGrant,
  deleteGrant,
  deleteAuthorizedPhone,
} from '../../api/authorizedPhonesApi'
import { authorizedPhonesKeys } from './authorizedPhones.keys'
import type {
  AuthorizedPhone,
  PhoneAuthorizationGrant,
  CreateAuthorizedPhonePayload,
  UpdateAuthorizedPhonePayload,
  CreateGrantPayload,
  UpdateGrantPayload,
} from '../../types/authorizedPhone.type'
import type { ApiError } from '../../api/apiError'

type UpdatePhoneVars = { id: number; payload: UpdateAuthorizedPhonePayload }
type CreateGrantVars = { phoneId: number; payload: CreateGrantPayload }
type UpdateGrantVars = { phoneId: number; grantId: number; payload: UpdateGrantPayload }

export function useCreateAuthorizedPhoneMutation() {
  const queryClient = useQueryClient()

  return useMutation<AuthorizedPhone, ApiError, CreateAuthorizedPhonePayload>({
    mutationFn: createAuthorizedPhone,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: authorizedPhonesKeys.all })
    },
  })
}

export function useUpdateAuthorizedPhoneMutation() {
  const queryClient = useQueryClient()

  return useMutation<AuthorizedPhone, ApiError, UpdatePhoneVars>({
    mutationFn: ({ id, payload }) => updateAuthorizedPhone(id, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: authorizedPhonesKeys.all })
    },
  })
}

export function useCreateGrantMutation() {
  const queryClient = useQueryClient()

  return useMutation<PhoneAuthorizationGrant, ApiError, CreateGrantVars>({
    mutationFn: ({ phoneId, payload }) => createGrant(phoneId, payload),
    onSuccess: async (_data, { phoneId }) => {
      await queryClient.invalidateQueries({ queryKey: authorizedPhonesKeys.all })
      await queryClient.invalidateQueries({ queryKey: authorizedPhonesKeys.grants(phoneId) })
    },
  })
}

export function useUpdateGrantMutation() {
  const queryClient = useQueryClient()

  return useMutation<PhoneAuthorizationGrant, ApiError, UpdateGrantVars>({
    mutationFn: ({ phoneId, grantId, payload }) => updateGrant(phoneId, grantId, payload),
    onSuccess: async (_data, { phoneId }) => {
      await queryClient.invalidateQueries({ queryKey: authorizedPhonesKeys.all })
      await queryClient.invalidateQueries({ queryKey: authorizedPhonesKeys.grants(phoneId) })
    },
  })
}

export function useDeleteGrantMutation() {
  const queryClient = useQueryClient()

  return useMutation<void, ApiError, { phoneId: number; grantId: number }>({
    mutationFn: ({ phoneId, grantId }) => deleteGrant(phoneId, grantId),
    onSuccess: async (_data, { phoneId }) => {
      await queryClient.invalidateQueries({ queryKey: authorizedPhonesKeys.all })
      await queryClient.invalidateQueries({ queryKey: authorizedPhonesKeys.grants(phoneId) })
    },
  })
}

export function useDeleteAuthorizedPhoneMutation() {
  const queryClient = useQueryClient()

  return useMutation<{ deleted: true; id: number }, ApiError, number>({
    mutationFn: deleteAuthorizedPhone,
    onSuccess: (_data, phoneId) => {
      queryClient.removeQueries({ queryKey: authorizedPhonesKeys.grants(phoneId) })
      queryClient.removeQueries({ queryKey: authorizedPhonesKeys.usage(phoneId) })
      queryClient.invalidateQueries({ queryKey: authorizedPhonesKeys.list() })
    },
  })
}
