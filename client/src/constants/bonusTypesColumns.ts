import type { ColDef, ValueGetterParams } from 'ag-grid-community'
import type { BonusType } from '../types/bonusType.type'
import { frequencyLabel, scopeLabel, valueTypeLabel } from '../utils/bonusLabels'

export function buildBonusTypesColumns(
  sederNameById: Map<number, string>,
): ColDef<BonusType>[] {
  return [
    {
      headerName: 'שם',
      field: 'name',
      minWidth: 150,
      flex: 1,
    },
    {
      headerName: 'תדירות',
      width: 110,
      valueGetter: ({ data }: ValueGetterParams<BonusType>) =>
        data ? frequencyLabel(data.frequency) : '',
    },
    {
      headerName: 'scope',
      width: 130,
      valueGetter: ({ data }: ValueGetterParams<BonusType>) =>
        data ? scopeLabel(data.scope) : '',
    },
    {
      headerName: 'סוג ערך',
      width: 110,
      valueGetter: ({ data }: ValueGetterParams<BonusType>) =>
        data ? valueTypeLabel(data.value_type) : '',
    },
    {
      headerName: 'סדרים',
      flex: 1,
      minWidth: 180,
      valueGetter: ({ data }: ValueGetterParams<BonusType>) => {
        if (!data) return ''
        if (!data.sedarim_ids.length) return '—'
        return data.sedarim_ids.map((id) => sederNameById.get(id) ?? `#${id}`).join(', ')
      },
    },
    {
      headerName: 'פעיל',
      width: 90,
      valueGetter: ({ data }: ValueGetterParams<BonusType>) =>
        data?.is_active ? 'כן' : 'לא',
    },
  ]
}
