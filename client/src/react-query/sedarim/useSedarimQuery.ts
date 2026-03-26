import { useQuery } from '@tanstack/react-query'
import { getSedarimWithDetails } from '../../api/sedarimApi'
import type { SederWithDetails } from '../../types/seder.type'
import type { ApiError } from '../../api/apiError'

export function useSedarimQuery() {
  return useQuery<SederWithDetails[], ApiError>({
    queryKey: ['sedarim'],
    queryFn: getSedarimWithDetails,
  })
}
