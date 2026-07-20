import type { OverlapConflict } from '../../../utils/dayReportSlots'

type ConflictBannerProps = {
  conflict: OverlapConflict | null
}

/**
 * באנר-סכנה כשמועמד-הטופס (זוג או אונס) חופף פריט תפוס קיים.
 * ההודעה ממוקדת לצד-ההתנגשות (`conflict.side`) - תחילת/סוף הטווח, או גנרית בבליעה.
 */
export function ConflictBanner({ conflict }: ConflictBannerProps) {
  if (!conflict) return null

  const baseMessage =
    conflict.kind === 'ones' ? 'חופף עם תקופת אונס קיימת' : 'חופף עם נוכחות קיימת'
  const sideSuffix =
    conflict.side === 'start'
      ? ' - בתחילת הטווח'
      : conflict.side === 'end'
        ? ' - בסוף הטווח'
        : ''
  const message = baseMessage + sideSuffix

  return (
    <div className="rounded-md bg-(--color-danger-bg) px-2.5 py-1.5 text-xs text-(--color-danger-text)">
      {message}
    </div>
  )
}
