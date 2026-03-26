import { useQuery } from '@tanstack/react-query'
import { getMe } from '../../api/authApi'
import type { MeResponse } from '../../types/auth.type'
import type { ApiError } from '../../api/apiError'

export function useMeQuery(enabled: boolean) {
  return useQuery<MeResponse, ApiError>({
    queryKey: ['auth', 'me'],
    queryFn: getMe,
    enabled,
  })
}

