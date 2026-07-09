import { queryOptions } from '@tanstack/react-query'
import { getSedarim, getSeder, getSederAvreichim } from '../../api/sedarimApi'
import { sedarimKeys } from './sedarim.keys'

export const sedarimQueries = {
  list: () => queryOptions({
    queryKey: sedarimKeys.list(),
    queryFn: getSedarim,
  }),
  detail: (id: number) => queryOptions({
    queryKey: sedarimKeys.detail(id),
    queryFn: () => getSeder(id),
    enabled: id > 0,
  }),
  avreichim: (sederId: number, includeHistory = false) => queryOptions({
    queryKey: sedarimKeys.avreichim(sederId, includeHistory),
    queryFn: () => getSederAvreichim(sederId, includeHistory),
    enabled: sederId > 0,
  }),
}
