import type {
  BonusAvailable,
  BonusReported,
  ReportBonusPayload,
  RemoveBonusPayload,
} from '../../../types/bonus.type'

export type BonusInputCellProps = {
  bonus: BonusAvailable
  /** דיווח קיים, או null/undefined אם אין דיווח. */
  report: BonusReported | null | undefined
  avreichId: number
  sederId: number
  /**
   * תאריך הדיווח (`YYYY-MM-DD`). לקורא יש אחריות להעביר תאריך שמתאים ל-frequency:
   * - daily: תאריך היום הספציפי.
   * - weekly: יום החמישי של שבוע הלוח (`getReportDateForWeekly(weekDates)`).
   * - monthly: תאריך כלשהו בחודש (השרת מנרמל).
   */
  date: string
  onReport: (payload: ReportBonusPayload) => void
  onRemove: (payload: RemoveBonusPayload) => void
  /** מנע עריכה (read-only). שימושי לדיווחים יומיים ללא session, או למצב archive. */
  disabled?: boolean
  /** title להצגה ב-hover כשה-cell disabled (למשל "דווח בסדר אחר", "אין נוכחות"). */
  disabledTitle?: string
}

/**
 * Cell טופס לדיווח/הסרת דיווח של בונוס בטבלה. Reusable —
 * משמש כיום בטבלה השבועית לבונוסים שבועיים, ויכול לשמש בכל
 * טבלה אחרת שמדווחת בונוסים inline (חודשי, חד-פעמי, וכו').
 *
 * Dispatch לפי `bonus.value_type`:
 * - `boolean` → checkbox.
 * - `select` → dropdown עם האופציות מהקטלוג.
 *
 * הקומפוננטה לא יודעת דבר על session/scope — היא רק שולחת את ה-payload
 * עם seder_id הנוכחי, וה-server מנרמל לפי scope (`per_seder`/`per_avreich`).
 */
export function BonusInputCell({
  bonus,
  report,
  avreichId,
  sederId,
  date,
  onReport,
  onRemove,
  disabled = false,
  disabledTitle,
}: BonusInputCellProps) {
  if (bonus.value_type === 'boolean') {
    const checked = !!report
    return (
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        title={disabled ? disabledTitle ?? '' : ''}
        onChange={(e) => {
          if (e.target.checked) {
            onReport({ avreich_id: avreichId, seder_id: sederId, date, bonus_code: bonus.code })
          } else {
            onRemove({ avreich_id: avreichId, bonus_code: bonus.code, date, seder_id: sederId })
          }
        }}
        className="h-4 w-4 cursor-pointer accent-(--color-primary) disabled:cursor-not-allowed"
      />
    )
  }

  // select
  const currentValue = report?.value ?? ''
  return (
    <select
      value={currentValue}
      disabled={disabled}
      title={disabled ? disabledTitle ?? '' : ''}
      onChange={(e) => {
        const next = e.target.value
        if (next === '') {
          onRemove({ avreich_id: avreichId, bonus_code: bonus.code, date, seder_id: sederId })
        } else {
          onReport({
            avreich_id: avreichId,
            seder_id: sederId,
            date,
            bonus_code: bonus.code,
            value: next,
          })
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
