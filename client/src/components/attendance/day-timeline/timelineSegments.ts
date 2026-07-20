import type { AttendanceRow, OnesPeriod } from '../../../types/attendance.type'
import { STATUS_CONFIG, type StatusTone } from '../../../constants/attendanceStatus'
import { timeToSeconds } from '../../../utils/time'
import type { SederBounds } from '../../../utils/dayReportSlots'

export type SegmentKind = 'attendance' | 'attendance_open' | 'ones' | 'gap'

export type TimelineSegment = {
  kind: SegmentKind
  startSec: number
  endSec: number
  /** מיקום התחלה כאחוז מטווח הסדר. */
  offsetPct: number
  /** רוחב כאחוז מטווח הסדר. */
  widthPct: number
  tone: StatusTone
  meta?: {
    onesStatus?: OnesPeriod['status']
    autoExit?: boolean
    entryId?: number | null
  }
}

const ATTENDANCE_TONE: StatusTone = STATUS_CONFIG.present.tone
const ONES_REGULAR_TONE: StatusTone = STATUS_CONFIG.ones_regular.tone
const ONES_PARTIAL_TONE: StatusTone = STATUS_CONFIG.ones_partial.tone
// נדחה = "חסר" - אדום מלא, מבדיל ויזואלית מאונס פעיל (sky/violet) ומצב-סופי (בלי hatch).
const ONES_REJECTED_TONE: StatusTone = STATUS_CONFIG.absent.tone
const GAP_TONE: StatusTone = 'gray'

type SegmentContent = Omit<TimelineSegment, 'offsetPct' | 'widthPct'>

/**
 * מקטעי ה-timeline על פני טווח הסדר: נוכחות (סגורה/פתוחה), אונס, ופערים אפורים.
 * read-only - מספק מבנה בלבד; הפיצול הוויזואלי של זוג פתוח ל"נצפה/ממתין" לפי `now`
 * נשאר באחריות displaySegments (שכבת הקומפוננטה).
 */
export function computeTimelineSegments(
  row: AttendanceRow,
  seder: SederBounds,
): TimelineSegment[] {
  const duration = seder.endSec - seder.startSec
  if (duration <= 0) return []

  const content: SegmentContent[] = []

  for (const e of row.events) {
    if (e.entry_time == null) continue
    const startSec = timeToSeconds(e.entry_time)
    if (e.exit_time == null) {
      content.push({
        kind: 'attendance_open',
        startSec,
        endSec: seder.endSec,
        tone: ATTENDANCE_TONE,
        meta: { entryId: e.entry_id },
      })
    } else {
      content.push({
        kind: 'attendance',
        startSec,
        endSec: timeToSeconds(e.exit_time),
        tone: ATTENDANCE_TONE,
        meta: { entryId: e.entry_id, autoExit: e.exit_source === 'auto' },
      })
    }
  }

  for (const p of row.ones?.periods ?? []) {
    content.push({
      kind: 'ones',
      startSec: timeToSeconds(p.absent_from),
      endSec: timeToSeconds(p.absent_to),
      tone:
        p.status === 'rejected'
          ? ONES_REJECTED_TONE
          : p.ones_type === 'regular'
            ? ONES_REGULAR_TONE
            : ONES_PARTIAL_TONE,
      meta: { onesStatus: p.status },
    })
  }

  const clamped = content
    .map((c) => {
      const startSec = Math.max(c.startSec, seder.startSec)
      const endSec = Math.min(c.endSec, seder.endSec)
      return endSec > startSec ? { ...c, startSec, endSec } : null
    })
    .filter((c): c is SegmentContent => c !== null)
    .sort((a, b) => a.startSec - b.startSec)

  const out: TimelineSegment[] = []
  const pushSeg = (s: SegmentContent) => {
    out.push({
      ...s,
      offsetPct: ((s.startSec - seder.startSec) / duration) * 100,
      widthPct: ((s.endSec - s.startSec) / duration) * 100,
    })
  }

  let cursor = seder.startSec
  for (const c of clamped) {
    if (c.startSec > cursor) {
      pushSeg({ kind: 'gap', startSec: cursor, endSec: c.startSec, tone: GAP_TONE })
    }
    pushSeg(c)
    cursor = Math.max(cursor, c.endSec)
  }
  if (cursor < seder.endSec) {
    pushSeg({ kind: 'gap', startSec: cursor, endSec: seder.endSec, tone: GAP_TONE })
  }

  return out
}
