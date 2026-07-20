import type {
  CalendarDay,
  CalendarPeriod,
  CalendarPeriodRef,
  PeriodFormValues,
  SederDisplayRow,
  SederMetaMap,
  UpdateDaySederItem,
} from '../types/calendar.type'

/** מזיז עוגן-חודש "YYYY-MM" ב-delta חודשים (יכול שלילי) ומחזיר "YYYY-MM". חשבון UTC. */
export function shiftMonth(anchor: string, delta: number): string {
  const [year, month] = anchor.split('-').map(Number)
  const d = new Date(Date.UTC(year, month - 1 + delta, 1))
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
}

/** מזיז תאריך "YYYY-MM-DD" ב-delta ימים (יכול שלילי). חשבון UTC. */
export function addDays(date: string, delta: number): string {
  const [y, m, d] = date.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d + delta))
  return dt.toISOString().slice(0, 10)
}

/**
 * מטריצת שבועות א'-ש' לחודש. days מכסה בדיוק את החודש (from=01 עד סוף).
 * מרפד תאים-ריקים (null) בתחילת השבוע הראשון ובסוף האחרון.
 */
export function buildMonthWeeks(
  days: CalendarDay[],
  monthAnchor: string,
): (CalendarDay | null)[][] {
  if (days.length === 0) return []
  const firstDate = `${monthAnchor}-01`
  const leadingBlanks = new Date(`${firstDate}T12:00:00Z`).getUTCDay() // 0=ראשון
  const cells: (CalendarDay | null)[] = [
    ...Array(leadingBlanks).fill(null),
    ...days,
  ]
  while (cells.length % 7 !== 0) cells.push(null)
  const weeks: (CalendarDay | null)[][] = []
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7))
  return weeks
}

export type PeriodSegment = {
  period: CalendarPeriodRef | null
  from: string
  to: string
  dayCount: number
}

export function toPeriodFormValues(entity: CalendarPeriod): PeriodFormValues {
  return {
    name: entity.name,
    period_type: entity.period_type,
    start_date: entity.start_date,
    end_date: entity.end_date,
    note: entity.note ?? '',
  }
}

/** רצפי-תקופות רצופים לפס. מקטע period:null = "לא מוגדר". */
export function derivePeriodSegments(days: CalendarDay[]): PeriodSegment[] {
  const segments: PeriodSegment[] = []
  for (const day of days) {
    const last = segments[segments.length - 1]
    const sameId = (last?.period?.id ?? null) === (day.period?.id ?? null)
    if (last && sameId) {
      last.to = day.date
      last.dayCount += 1
    } else {
      segments.push({ period: day.period, from: day.date, to: day.date, dayCount: 1 })
    }
  }
  return segments
}

export type MonthCoverage = 'empty' | 'partial' | 'full'

/** כיסוי החודש לפי מקטעי-הפס: empty=ריק, partial=גם תקופה וגם פער, full=מכוסה. */
export function deriveMonthCoverage(segments: PeriodSegment[]): MonthCoverage {
  if (segments.length === 0) return 'empty'
  const hasDefined = segments.some((s) => s.period !== null)
  const hasGap = segments.some((s) => s.period === null)
  if (hasDefined && hasGap) return 'partial'
  return hasDefined ? 'full' : 'empty'
}

/** ממזג סדרים פעילים עם day.sedarim; סדר חסר = not_operating. */
export function buildDaySederRows(
  day: CalendarDay | undefined,
  sederMap: SederMetaMap,
): SederDisplayRow[] {
  return [...sederMap.entries()].map(([seder_id, meta]) => {
    const entry = day?.sedarim.find((s) => s.seder_id === seder_id)
    if (!entry) {
      return {
        seder_id,
        name: meta.name,
        colorIndex: meta.colorIndex,
        operates: false,
        start_time: null,
        end_time: null,
        source: 'not_operating',
        note: null,
      }
    }
    return {
      seder_id,
      name: meta.name,
      colorIndex: meta.colorIndex,
      operates: entry.operates,
      start_time: entry.start_time ?? null,
      end_time: entry.end_time ?? null,
      source: entry.source,
      note: entry.note,
    }
  })
}

/** רק מקורות-override אמיתיים - pattern/fallback לא נשלחים (מונע קיבוע ל-DB). */
export function buildDaySederRoundTrip(
  day: CalendarDay | undefined,
): UpdateDaySederItem[] {
  if (!day) return []
  return day.sedarim
    .filter(
      (s) =>
        s.source === 'override' ||
        s.source === 'off_pattern' ||
        s.source === 'canceled',
    )
    .map((s) =>
      s.source === 'canceled'
        ? { seder_id: s.seder_id, is_canceled: true, note: s.note }
        : {
            seder_id: s.seder_id,
            start_time: s.start_time as string,
            end_time: s.end_time as string,
            note: s.note,
          },
    )
}
