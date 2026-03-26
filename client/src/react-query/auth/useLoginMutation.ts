import { useMutation } from '@tanstack/react-query'
import { login } from '../../api/authApi'
import { type LoginPayload, type LoginResponse } from '../../types/auth.type'
import type { ApiError } from '../../api/apiError'

export function useLoginMutation() {
  return useMutation<LoginResponse, ApiError, LoginPayload>({
    mutationFn: (payload) => login(payload),
  })
}

