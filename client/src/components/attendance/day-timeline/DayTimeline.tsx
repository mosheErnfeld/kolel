import type { AttendanceRow, SederTimeRange } from '../../../types/attendance.type'
import { computeTimelineSegments } from './timelineSegments'
import { currentSecondsInIsrael, timeToSeconds, todayISO } from '../../../utils/time'
import { TimelineAxis } from './TimelineAxis'
import { TimelineTrack } from './TimelineTrack'
import { toDisplaySegments } from './displaySegments'

type DayTimelineProps = {
  row: AttendanceRow
  date: string
  seder?: SederTimeRange
}

// פס נתיב-יחיד read-only מעל הלוגיקה הטהורה. `now` snapshot יחיד בפתיחה (בלי tick),
// מוזרק מטה לפיצול הכניסה-הפתוחה ולמיקום קו-"עכשיו".
export function DayTimeline({ row, date, seder }: DayTimelineProps) {
  if (!seder) return null
  const startSec = timeToSeconds(seder.start_time)
  const endSec = timeToSeconds(seder.end_time)
  if (!(endSec > startSec)) return null

  const segments = computeTimelineSegments(row, { startSec, endSec })
  if (segments.length === 0) return null

  const now = currentSecondsInIsrael()
  const isToday = date === todayISO()
  const display = toDisplaySegments(segments, { isToday, now })

  // קו-"עכשיו" רק כשיש כניסה-פתוחה חיה (היום + בחלון); יושב על גבול הפיצול.
  const hasLiveOpen =
    isToday &&
    segments.some((s) => s.kind === 'attendance_open' && s.startSec < now && now < s.endSec)
  const nowPct = hasLiveOpen ? ((now - startSec) / (endSec - startSec)) * 100 : null

  return (
    <div className="flex flex-col gap-1">
      <TimelineTrack segments={display} nowPct={nowPct} />
      <TimelineAxis startSec={startSec} endSec={endSec} />
    </div>
  )
}
