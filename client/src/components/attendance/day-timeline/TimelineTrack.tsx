import { TimelineSegment } from './TimelineSegment'
import type { DisplaySegment } from './displaySegments'

const AUTO_EXIT_TOOLTIP = 'יציאה אוטומטית - כנראה לא מדויקת, לתיקון'

type TimelineTrackProps = {
  segments: DisplaySegment[]
  /** מיקום קו-"עכשיו" כאחוז; null = לא מציגים (אין כניסה-פתוחה חיה). */
  nowPct: number | null
}

// dir=rtl: הזמן זורם ימין->שמאל, תחילת-הסדר בקצה הימני.
// flex לפי widthPct; מקטעי-תוכן לא מתכווצים (min-width), הפערים סופגים את ההפרש.
// קו-"עכשיו" ורסיסי-auto-exit הם overlays אבסולוטיים לפי אחוזים, מעל פריטי ה-flex.
export function TimelineTrack({ segments, nowPct }: TimelineTrackProps) {
  const autoExitMarks = segments
    .filter((s) => s.kind === 'attendance' && s.meta?.autoExit)
    .map((s) => s.offsetPct + s.widthPct)

  return (
    <div
      dir="rtl"
      className="relative flex h-7 w-full overflow-hidden rounded-lg border border-(--color-border) bg-(--color-bg-app)"
    >
      {segments.map((seg, i) => (
        <TimelineSegment key={`${seg.kind}-${seg.startSec}-${i}`} seg={seg} />
      ))}

      {autoExitMarks.map((pct, i) => (
        <div
          key={`auto-${i}`}
          title={AUTO_EXIT_TOOLTIP}
          className="absolute inset-y-0 w-[3px] translate-x-1/2 bg-amber-500"
          style={{ insetInlineStart: `${pct}%` }}
        />
      ))}

      {nowPct != null && (
        <div
          className="pointer-events-none absolute inset-y-0 w-0.5 translate-x-1/2 bg-gray-800"
          style={{ insetInlineStart: `${nowPct}%` }}
        />
      )}
    </div>
  )
}
