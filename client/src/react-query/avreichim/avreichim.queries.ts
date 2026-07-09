import { queryOptions } from '@tanstack/react-query'
import { getAvreichim, getAvreichById } from '../../api/avreichimApi'
import { avreichimKeys } from './avreichim.keys'

export const avreichimQueries = {
  list: (includeInactive?: boolean) => queryOptions({
    queryKey: avreichimKeys.list(includeInactive),
    queryFn: () => getAvreichim({ includeInactive }),
  }),
  detail: (id: string) => queryOptions({
    queryKey: avreichimKeys.detail(id),
    queryFn: () => getAvreichById(id),
    enabled: Boolean(id),
  }),
}
