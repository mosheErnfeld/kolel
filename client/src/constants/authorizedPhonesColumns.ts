import type { ColDef } from 'ag-grid-community'
import { PhoneStatusCellRenderer } from '../components/authorized-phones/StatusBadge'
import type { PhoneRow } from '../components/authorized-phones/AuthorizedPhones'
import type { AuthorizedPhone } from '../types/authorizedPhone.type'
import { formatFullName } from '../utils/name'

function formatCreatedBy(row: AuthorizedPhone): string {
  const name = formatFullName({
    first_name: row.grant_created_by_first_name ?? row.created_by_first_name,
    last_name: row.grant_created_by_last_name ?? row.created_by_last_name,
  })
  return name || '-'
}

export const AUTHORIZED_PHONE_COLUMN_DEFS: ColDef<PhoneRow>[] = [
  {
    headerName: 'מספר טלפון',
    field: 'phone',
  },
  {
    headerName: 'תיאור',
    field: 'description',
  },
  {
    headerName: 'סטטוס',
    cellRenderer: PhoneStatusCellRenderer,
    sortable: false,
    filter: false,
    width: 200,
    maxWidth: 240,
  },
  {
    headerName: 'נוסף ע״י',
    valueGetter: ({ data }) => (data ? formatCreatedBy(data) : ''),
    width: 140,
    maxWidth: 180,
  },
]
