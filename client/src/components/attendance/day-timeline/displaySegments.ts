import type { TimelineSegment } from './timelineSegments'

/**
 * מקטע-תצוגה: מקטע-A + וריאנט ויזואלי שנגזר מ-`now` (שכבת הקומפוננטה בלבד,
 * כדי לא לזהם את מכונת-המצבים הטהורה ב-dayReportSlots).
 */
export type DisplaySegment = TimelineSegment & {
  variant?: 'open_observed' | 'open_pending'
}

/**
 * פיצול ויזואלי תלוי-`now`: כניסה-פתוחה היום ובחלון הסדר נחתכת ל-
 * חלק נצפה מלא `[כניסה, עכשיו]` + חלק ממתין מקווקו `[עכשיו, סוף-סדר]`.
 * כל שאר המקטעים עוברים כמות-שהם (כולל fallback C1 לכניסה-פתוחה לא-היום).
 */
export function toDisplaySegments(
  segments: TimelineSegment[],
  { isToday, now }: { isToday: boolean; now: number },
): DisplaySegment[] {
  const out: DisplaySegment[] = []
  for (const seg of segments) {
    if (
      seg.kind === 'attendance_open' &&
      isToday &&
      seg.startSec < now &&
      now < seg.endSec
    ) {
      const observedWidth =
        (seg.widthPct * (now - seg.startSec)) / (seg.endSec - seg.startSec)
      out.push({ ...seg, endSec: now, widthPct: observedWidth, variant: 'open_observed' })
      out.push({
        ...seg,
        startSec: now,
        offsetPct: seg.offsetPct + observedWidth,
        widthPct: seg.widthPct - observedWidth,
        variant: 'open_pending',
      })
    } else {
      out.push(seg)
    }
  }
  return out
}
