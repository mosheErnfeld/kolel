import { queryOptions } from '@tanstack/react-query'
import { getBonusTypes, getBonusType } from '../../api/bonusTypeApi'
import { bonusTypesKeys } from './bonusTypes.keys'

export const bonusTypesQueries = {
  list: () =>
    queryOptions({
      queryKey: bonusTypesKeys.list(),
      queryFn: getBonusTypes,
    }),
  detail: (id: number) =>
    queryOptions({
      queryKey: bonusTypesKeys.detail(id),
      queryFn: () => getBonusType(id),
    }),
}
