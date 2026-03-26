import { useQuery } from '@tanstack/react-query'
import { getAvreichById, getAvreichim } from '../../api/avreichimApi'
import type { Avreich } from '../../types/avreich.type'
import type { ApiError } from '../../api/apiError'

export function useAvreichimQuery() {
  return useQuery<Avreich[], ApiError>({
    queryKey: ['avreichim'],
    queryFn: getAvreichim,
  })
}

export function useAvreichByIdQuery(id: string) {
  return useQuery<Avreich, ApiError>({
    queryKey: ['avreichim', id],
    queryFn: () => getAvreichById(id),
    enabled: Boolean(id),
  })
}
