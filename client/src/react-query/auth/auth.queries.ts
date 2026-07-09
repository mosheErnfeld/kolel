import { queryOptions } from '@tanstack/react-query'
import { getMe } from '../../api/authApi'
import { authKeys } from './auth.keys'

export const authQueries = {
  me: (enabled: boolean) => queryOptions({
    queryKey: authKeys.me(),
    queryFn: getMe,
    enabled,
  }),
}
