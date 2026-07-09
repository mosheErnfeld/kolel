import { queryOptions } from '@tanstack/react-query'
import { getAuthorizedPhones, getGrants, getAuthorizedPhoneUsage } from '../../api/authorizedPhonesApi'
import { authorizedPhonesKeys } from './authorizedPhones.keys'

export const authorizedPhonesQueries = {
  list: () =>
    queryOptions({
      queryKey: authorizedPhonesKeys.list(),
      queryFn: getAuthorizedPhones,
    }),
  grants: (phoneId: number) =>
    queryOptions({
      queryKey: authorizedPhonesKeys.grants(phoneId),
      queryFn: () => getGrants(phoneId),
    }),
  usage: (phoneId: number) =>
    queryOptions({
      queryKey: authorizedPhonesKeys.usage(phoneId),
      queryFn: () => getAuthorizedPhoneUsage(phoneId),
    }),
}
