import type { ICellRendererParams } from 'ag-grid-community'
import type { Avreich } from '../../types/avreich.type'
import { ValidityBadge } from '../common/ValidityBadge'
import { AVREICH_VOCAB } from '../../utils/validity'
import { todayISO } from '../../utils/time'

export function AvreichStatusCell({ data }: ICellRendererParams<Avreich>) {
  if (!data) return null
  return (
    <ValidityBadge
      interval={{
        valid_from: data.effective_period_valid_from,
        valid_to: data.effective_period_valid_to,
      }}
      today={todayISO()}
      vocab={AVREICH_VOCAB}
    />
  )
}
