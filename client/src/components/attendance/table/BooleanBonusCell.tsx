import type { AttendanceRow } from '../../../types/attendance.type'
import type { BonusAvailable, BonusReported, ReportBonusPayload, RemoveBonusPayload } from '../../../types/bonus.type'

export type BonusCellProps = {
  row: AttendanceRow
  bonus: BonusAvailable
  reported: BonusReported | undefined
  sederId: number
  date: string
  onReport: (payload: ReportBonusPayload) => void
  onRemove: (payload: RemoveBonusPayload) => void
}

export function BooleanBonusCell({ row, bonus, reported, sederId, date, onReport, onRemove }: BonusCellProps) {
  const checked = !!reported
  const hasSession = row.session_id !== null
  const reportedElsewhere = !hasSession && checked
  return (
    <input
      type="checkbox"
      checked={checked}
      disabled={!hasSession && !checked}
      title={reportedElsewhere ? 'דווח בסדר אחר' : ''}
      onChange={(e) => {
        if (e.target.checked) {
          onReport({ avreich_id: row.avreich_id, seder_id: sederId, date, bonus_code: bonus.code })
        } else {
          onRemove({ avreich_id: row.avreich_id, bonus_code: bonus.code, date, seder_id: sederId })
        }
      }}
      className="h-4 w-4 cursor-pointer accent-(--color-primary) disabled:cursor-not-allowed"
    />
  )
}
