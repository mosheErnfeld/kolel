import { TONE_STYLES } from '../../../constants/attendanceStatus'
import { secondsToHM } from '../../../utils/time'
import type { DisplaySegment } from './displaySegments'

// hatch בכיוונים הפוכים כדי לבדל "מקווקו" שונים (כניסה-פתוחה ממתינה מול אונס-ממתין).
const HATCH_REVERSE =
  'repeating-linear-gradient(-45deg, rgba(255,255,255,0.6) 0 4px, transparent 4px 8px)'
const HATCH_FORWARD =
  'repeating-linear-gradient(45deg, rgba(255,255,255,0.6) 0 4px, transparent 4px 8px)'

function segmentLabel(seg: DisplaySegment): string {
  switch (seg.kind) {
    case 'attendance':
    case 'attendance_open':
      return 'נוכחות'
    case 'ones':
      if (seg.meta?.onesStatus === 'pending') return 'אונס (ממתין לאישור)'
      if (seg.meta?.onesStatus === 'rejected') return 'אונס - נדחה (לא אושר)'
      return 'אונס'
    case 'gap':
      return 'לא דווח'
  }
}

function hatchFor(seg: DisplaySegment): string | undefined {
  if (seg.variant === 'open_observed') return undefined
  if (seg.variant === 'open_pending') return HATCH_REVERSE
  if (seg.kind === 'attendance_open') return HATCH_REVERSE
  if (seg.kind === 'ones' && seg.meta?.onesStatus === 'pending') return HATCH_FORWARD
  return undefined
}

export function TimelineSegment({ seg }: { seg: DisplaySegment }) {
  const isGap = seg.kind === 'gap'
  const title = `${segmentLabel(seg)} · ${secondsToHM(seg.startSec)}-${secondsToHM(seg.endSec)}`
  return (
    <div
      title={title}
      className={`h-full ${TONE_STYLES[seg.tone].dot} ${isGap ? 'opacity-40' : 'min-w-1.5'}`}
      style={{
        flex: `0 ${isGap ? 1 : 0} ${seg.widthPct}%`,
        backgroundImage: hatchFor(seg),
      }}
    />
  )
}
