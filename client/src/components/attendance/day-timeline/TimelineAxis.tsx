import { secondsToHM } from '../../../utils/time'

type TimelineAxisProps = { startSec: number; endSec: number }

// תחילה+סוף תמיד; שעות עגולות רק כשהרוחב מאפשר (לא צפוף, לא נוגע בקצוות).
export function TimelineAxis({ startSec, endSec }: TimelineAxisProps) {
  const duration = endSec - startSec
  const hourPct = (3600 / duration) * 100
  const ticks: number[] = []
  if (hourPct >= 15) {
    for (let h = Math.ceil(startSec / 3600); h * 3600 < endSec; h++) {
      const pct = ((h * 3600 - startSec) / duration) * 100
      if (pct >= 8 && pct <= 92) ticks.push(h * 3600)
    }
  }

  return (
    <div dir="rtl" className="relative h-4 text-[10px] text-(--color-text-muted)">
      <span className="absolute inset-s-0">{secondsToHM(startSec)}</span>
      {ticks.map((t) => (
        <span
          key={t}
          className="absolute translate-x-1/2"
          style={{ insetInlineStart: `${((t - startSec) / duration) * 100}%` }}
        >
          {secondsToHM(t)}
        </span>
      ))}
      <span className="absolute inset-e-0">{secondsToHM(endSec)}</span>
    </div>
  )
}
