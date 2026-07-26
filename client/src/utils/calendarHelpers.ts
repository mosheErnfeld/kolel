import type {
  CalendarDay,
  CalendarPeriod,
  CalendarPeriodRef,
  DayFormValues,
  PeriodFormValues,
  SederDisplayRow,
  SederFormRow,
  SederMetaMap,
  UpdateDayPayload,
  UpdateDaySederItem,
} from '../types/calendar.type'
import { formatHM } from './time'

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

export function buildDaySederFormRows(
  day: CalendarDay | undefined,
  sederMap: SederMetaMap,
): SederFormRow[] {
  return buildDaySederRows(day, sederMap).map((r) => ({
    seder_id: r.seder_id,
    name: r.name,
    colorIndex: r.colorIndex,
    source: r.source,
    operates: r.operates,
    start_time: r.start_time,
    end_time: r.end_time,
    note: r.note,
    mode:
      r.source === 'canceled'
        ? 'canceled'
        : r.source === 'override' || r.source === 'off_pattern'
          ? 'custom'
          : 'default',
    hoursMode: 'absolute',
    start_time_input: r.start_time ? formatHM(r.start_time) : '',
    end_time_input: r.end_time ? formatHM(r.end_time) : '',
    start_offset_minutes: '0',
    end_offset_minutes: '0',
  }))
}

/** בונה פריטי-סדר ל-PUT: custom + canceled. default = אין override (הסרה אם היה). */
export function buildDaySederPayload(rows: SederFormRow[]): UpdateDaySederItem[] {
  const items: UpdateDaySederItem[] = []
  for (const r of rows) {
    if (r.mode === 'custom') {
      if (r.hoursMode === 'relative') {
        items.push({
          seder_id: r.seder_id,
          start_offset_minutes: Number(r.start_offset_minutes),
          end_offset_minutes: Number(r.end_offset_minutes),
          note: r.note,
        })
      } else {
        items.push({
          seder_id: r.seder_id,
          start_time: r.start_time_input,
          end_time: r.end_time_input,
          note: r.note,
        })
      }
      continue
    }
    if (r.mode === 'canceled') {
      items.push({ seder_id: r.seder_id, is_canceled: true, note: r.note })
    }
  }
  return items
}

/** ש2: no_learning => sedarim:[]; ש3: day_type רק כש-override אמיתי / dirty. */
export function buildUpdateDayPayload(args: {
  values: DayFormValues
  day: CalendarDay
  dayTypeDirty: boolean
  reasonDirty: boolean
}): UpdateDayPayload {
  const { values, day, dayTypeDirty, reasonDirty } = args
  const sendDayType =
    dayTypeDirty || reasonDirty || day.day_type_source === 'override'
  const sedarim =
    values.day_type === 'no_learning' ? [] : buildDaySederPayload(values.sedarim)
  return {
    day_type: sendDayType ? values.day_type : null,
    reason: sendDayType ? values.reason.trim() || null : null,
    sedarim,
  }
}
