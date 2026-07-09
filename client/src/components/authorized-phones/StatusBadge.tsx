import type { ICellRendererParams } from 'ag-grid-community'
import type { BadgeConfig } from '../../utils/grantUtils'
import type { PhoneRow } from './AuthorizedPhones'

type StatusBadgeProps = {
  config: BadgeConfig
  /** גודל הנקודה בפיקסלים. ברירת מחדל: 7 */
  dotSize?: number
}

export function StatusBadge({ config, dotSize = 7 }: StatusBadgeProps) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        fontSize: '12px',
        fontWeight: 500,
        color: config.textColor,
        whiteSpace: 'nowrap',
      }}
    >
      <span
        style={{
          width: dotSize,
          height: dotSize,
          borderRadius: '50%',
          background: config.dotColor,
          flexShrink: 0,
          display: 'inline-block',
        }}
      />
      {config.label}
    </span>
  )
}

/** Adapter ל-ag-grid: badge מחושב ב-AuthorizedPhones (_statusBadge). */
export function PhoneStatusCellRenderer({ data }: ICellRendererParams<PhoneRow>) {
  if (!data?._statusBadge) return null
  return <StatusBadge config={data._statusBadge} />
}
