import type { BonusCellProps } from './BooleanBonusCell'

export function SelectBonusCell({ row, bonus, reported, sederId, date, onReport, onRemove }: BonusCellProps) {
  const currentValue = reported?.value ?? ''
  const hasSession = row.session_id !== null
  const reportedElsewhere = !hasSession && !!reported
  const isDisabled = (!hasSession && !reported) || reportedElsewhere

  return (
    <select
      value={currentValue}
      disabled={isDisabled}
      title={reportedElsewhere ? 'דווח בסדר אחר' : ''}
      onChange={(e) => {
        const next = e.target.value
        if (next === '') {
          onRemove({ avreich_id: row.avreich_id, bonus_code: bonus.code, date, seder_id: sederId })
        } else {
          onReport({ avreich_id: row.avreich_id, seder_id: sederId, date, bonus_code: bonus.code, value: next })
        }
      }}
      className="w-full cursor-pointer rounded border border-(--color-border) bg-(--color-bg-surface) px-2 py-1 text-xs text-(--color-text-primary) outline-none transition focus:border-(--color-primary) focus:ring-1 focus:ring-(--color-primary-soft) disabled:cursor-not-allowed disabled:opacity-60"
    >
      <option value="">—</option>
      {bonus.options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  )
}
