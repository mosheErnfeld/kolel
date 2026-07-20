import type {
  AttendanceRow,
  AttendanceEventPair,
  OnesPeriod,
} from '../types/attendance.type'
import { timeToSeconds } from './time'

/**
 * שכבת לוגיקה טהורה (ללא React) לטאב הנוכחות היומי - מקור-אמת אחד למכונת-המצבים
 * של דיווח נוכחות/אונס. משקפת 1:1 את סמנטיקת השרת
 * (server/services/attendance.service.js): חפיפה inclusive, כניסה פתוחה תופסת עד סוף-הסדר.
 *
 * `now` מוזרק תמיד דרך SederBounds/קריאות חיצוניות - הפונקציות לא קוראות לשעון בעצמן,
 * כדי לשמר טהרה ובדיקתיות.
 */

/** גבולות הסדר בשניות מאז חצות (שעון ישראל). נגזר מ-seder.start_time/end_time דרך timeToSeconds. */
export type SederBounds = { startSec: number; endSec: number }

export type ReportingState = {
  /** הזוג הפתוח (entry בלי exit), אם קיים. */
  openEntry: AttendanceEventPair | null
  /** ניתן לדווח כניסה חדשה (= אין כניסה פתוחה וקיים פער ראוי-לדיווח). */
  canReportEntry: boolean
  /** ניתן לדווח יציאה (= יש כניסה פתוחה לסגור). */
  canReportExit: boolean
  /** ניתן לדווח אונס (= קיים פער פנוי שאינו נתפס ע"י נוכחות/אונס). */
  canReportOnes: boolean
  /** הסבר עברי כשהוספת כניסה חסומה (כניסה פתוחה / אין פער), אחרת null. */
  entryBlockReason: string | null
  /** הסבר עברי כשהוספת אונס חסומה (אין פער), אחרת null. */
  onesBlockReason: string | null
}

const BLOCK_OPEN_ENTRY = 'יש כניסה פתוחה - ניתן רק לדווח יציאה'
const BLOCK_FULL_ENTRY = 'אין זמן פנוי לדווח כניסה'
const BLOCK_FULL_ONES = 'אין זמן פנוי בסדר לתקופת אונס'

/**
 * יחידת-זמן מינימלית להרחקת ערך מוצע מגבול של שכן. השרת inclusive (`<=`/`>=`),
 * ולכן ערך שנושק לשכן נדחה כחפיפה - הצעה תקפה חייבת להיות "פנימית" ביחידה אחת.
 * שנייה אחת: הדחיפה בלתי-נראית בקלט-הדקות (TimeField native) אך שומרת על
 * כלל-החפיפה ברמת-השנייה של השרת (גם נוכחות וגם אונס).
 */
const SUGGEST_UNIT_SEC = 1

type Interval = { startSec: number; endSec: number }

/** סוג הפריט התופס: נוכחות (זוג) או אונס. */
export type OccupiedKind = 'attendance' | 'ones'

/**
 * אינטרוול-תפוס מתויג-זהות: raw (לא-קטום), נושא את סוג-הפריט ומזההו
 * (`entry_id` לזוג, `id` לאונס; `null` לפריט-חדש שטרם נשמר). מקור-אמת אחד
 * שמשרת גם את הפערים (freeGaps/reportableGaps) וגם את שיקוף-החפיפה (mirror).
 */
type OccupiedInterval = Interval & {
  kind: OccupiedKind
  id: number | null
}

/**
 * מתאר התנגשות שמחזירים עוטפי-הוולידציה - הפריט התופס שחפף, או null.
 * `side` ממקד את ההודעה: `'start'` = המועמד מתחיל בתוך הפריט-החופף (הכניסה/משעה),
 * `'end'` = המועמד מסתיים בתוכו (היציאה/עד-שעה), `null` = בליעה (הכלה בשני הכיוונים).
 */
export type OverlapConflict = {
  kind: OccupiedKind
  id: number | null
  startSec: number
  endSec: number
  side: 'start' | 'end' | null
}

/**
 * חפיפה inclusive המונעת גם צמידות בקצוות (`<=` / `>=`).
 * משקף את checkOverlap בשרת (attendance.service.js): שני אינטרוולים חופפים
 * אם aStart <= bEnd וגם aEnd >= bStart.
 */
function overlaps(
  aStart: number,
  aEnd: number,
  bStart: number,
  bEnd: number,
): boolean {
  return aStart <= bEnd && aEnd >= bStart
}

/** הזוג הפתוח (entry קיים, exit חסר), אם יש. */
function findOpenEntry(row: AttendanceRow): AttendanceEventPair | null {
  return (
    row.events.find((e) => e.entry_time != null && e.exit_time == null) ?? null
  )
}

/** האם קיימת כניסה-פתוחה (entry בלי exit). מקור-אמת אחד, בלי תלות בגבולות-הסדר. */
export function hasOpenEntry(row: AttendanceRow): boolean {
  return findOpenEntry(row) !== null
}

/**
 * טווחי הזמן ה"תפוסים" בתוך הסדר: נוכחות (זוג סגור = [entry,exit], זוג פתוח = [entry, סוף-סדר])
 * וכל תקופות האונס - כולל rejected (נדחה תופס משבצת-זמן לצורכי חפיפה, ומשקף
 * את השרת). תואם את תפיסת הכניסה הפתוחה בשרת.
 */
function occupiedIntervals(
  row: AttendanceRow,
  seder: SederBounds,
): OccupiedInterval[] {
  const out: OccupiedInterval[] = []
  for (const e of row.events) {
    if (e.entry_time == null) continue
    const startSec = timeToSeconds(e.entry_time)
    const endSec = e.exit_time != null ? timeToSeconds(e.exit_time) : seder.endSec
    out.push({ startSec, endSec, kind: 'attendance', id: e.entry_id })
  }
  for (const p of row.ones?.periods ?? []) {
    out.push({
      startSec: timeToSeconds(p.absent_from),
      endSec: timeToSeconds(p.absent_to),
      kind: 'ones',
      id: p.id,
    })
  }
  return out
}

/**
 * מכריע את צד-ההתנגשות של מועמד מול פריט-תפוס חופף (נקרא רק אחרי `overlaps` חיובי):
 * `'start'` אם רק תחילת-המועמד בפנים, `'end'` אם רק סופו בפנים, `null` בבליעה
 * (שני הקצוות בפנים = המועמד מוכל, או שניהם בחוץ = המועמד מכיל את הפריט).
 */
function resolveConflictSide(
  candidate: Interval,
  occupied: OccupiedInterval,
): 'start' | 'end' | null {
  const startInside =
    candidate.startSec >= occupied.startSec && candidate.startSec <= occupied.endSec
  const endInside =
    candidate.endSec >= occupied.startSec && candidate.endSec <= occupied.endSec
  if (startInside && !endInside) return 'start'
  if (endInside && !startInside) return 'end'
  return null
}

/**
 * הליבה המשותפת לזוג ולאונס: בודק מועמד `[start,end]` (raw) מול קבוצת-התפוסה
 * המלאה, עם החרגת-עצמי לפי `{kind,id}` (הפריט הנערך). מחזיר את הפריט החופף
 * הראשון או null. ההבדל היחיד בין זוג לאונס הוא איזה פריט מחריגים.
 */
function findOverlapConflict(
  candidate: Interval,
  occupied: OccupiedInterval[],
  exclude: { kind: OccupiedKind; id: number | null },
): OverlapConflict | null {
  for (const o of occupied) {
    if (o.kind === exclude.kind && exclude.id != null && o.id === exclude.id) {
      continue
    }
    if (overlaps(candidate.startSec, candidate.endSec, o.startSec, o.endSec)) {
      return {
        kind: o.kind,
        id: o.id,
        startSec: o.startSec,
        endSec: o.endSec,
        side: resolveConflictSide(candidate, o),
      }
    }
  }
  return null
}

/**
 * שיקוף checkOverlap + checkAttendanceOnesOverlap בשרת: מועמד-זוג מול כל התפוסה
 * (נוכחות+אונס). מועמד-פתוח (בלי יציאה) תופס עד סוף-הסדר. `excludeEntryId`
 * מחריג את הזוג הנערך. מחזיר מתאר-התנגשות או null.
 */
export function validatePairCandidate(
  row: AttendanceRow,
  seder: SederBounds,
  entrySec: number,
  exitSec: number | null,
  excludeEntryId?: number | null,
): OverlapConflict | null {
  const candidate: Interval = {
    startSec: entrySec,
    endSec: exitSec ?? seder.endSec,
  }
  return findOverlapConflict(candidate, occupiedIntervals(row, seder), {
    kind: 'attendance',
    id: excludeEntryId ?? null,
  })
}

/**
 * שיקוף חפיפת ones<->ones + ones<->attendance מ-assertOnesInvariants בשרת:
 * מועמד-אונס מול כל התפוסה. `excludeOnesId` מחריג את האונס הנערך.
 * מחזיר מתאר-התנגשות או null.
 */
export function validateOnesCandidate(
  row: AttendanceRow,
  seder: SederBounds,
  fromSec: number,
  toSec: number,
  excludeOnesId?: number | null,
): OverlapConflict | null {
  const candidate: Interval = { startSec: fromSec, endSec: toSec }
  return findOverlapConflict(candidate, occupiedIntervals(row, seder), {
    kind: 'ones',
    id: excludeOnesId ?? null,
  })
}

/**
 * נרמול-שמרני של מועמד `[startSec,endSec]`: קצה שנוגע-בדיוק (touch, נקודת-חפיפה
 * יחידה) בגבול של שכן-תפוס נדחף פנימה ב-`SUGGEST_UNIT_SEC`, כדי שכלל ה-inclusive
 * בשרת לא ייחשב את הנגיעה כחפיפה. גבול-הסדר עצמו לעולם לא נדחף (כדי שאונס-מלא
 * יישאר `regular`). כל דחיפה מאומתת-מחדש מול כל התפוסה (fallback): אם התוצאה
 * אינה נקייה-וחוקית לחלוטין (חפיפה-עמוקה, פער-זעיר בין שני שכנים, או דחיפה
 * שיוצרת מגע-חדש) - מוחזר המועמד המקורי כמות-שהוא, וה-mirror הקיים חוסם אותו.
 * טהורה - לא קובעת בעצמה מה "לא-חוקי"; רק משתמשת ב-`findOverlapConflict` הקיים.
 */
export function normalizeCandidate(
  row: AttendanceRow,
  seder: SederBounds,
  startSec: number,
  endSec: number,
  exclude: { kind: OccupiedKind; id: number | null },
): { startSec: number; endSec: number } {
  const occupied = occupiedIntervals(row, seder)
  const touchesStart = (sec: number) =>
    occupied.some(
      (o) =>
        !(o.kind === exclude.kind && exclude.id != null && o.id === exclude.id) &&
        o.endSec === sec,
    )
  const touchesEnd = (sec: number) =>
    occupied.some(
      (o) =>
        !(o.kind === exclude.kind && exclude.id != null && o.id === exclude.id) &&
        o.startSec === sec,
    )

  const newStart =
    startSec > seder.startSec && touchesStart(startSec)
      ? startSec + SUGGEST_UNIT_SEC
      : startSec
  const newEnd =
    endSec < seder.endSec && touchesEnd(endSec) ? endSec - SUGGEST_UNIT_SEC : endSec

  if (newStart === startSec && newEnd === endSec) return { startSec, endSec }

  const candidate: Interval = { startSec: newStart, endSec: newEnd }
  const clean =
    newEnd > newStart && findOverlapConflict(candidate, occupied, exclude) === null
  return clean ? candidate : { startSec, endSec }
}

/**
 * גזירת `ones_type` מהטווח: `regular` כשהטווח מכסה בדיוק את גבולות-הסדר
 * (כיסוי-מלא), אחרת `partial`. השוואה בשניות. משקף את reportOnes בשרת
 * (ב-`regular` השרת כופה גבולות-סדר ומתעלם מ-absent_from/to).
 */
export function deriveOnesType(
  fromSec: number,
  toSec: number,
  seder: SederBounds,
): 'regular' | 'partial' {
  return fromSec === seder.startSec && toSec === seder.endSec
    ? 'regular'
    : 'partial'
}

/** קיטום אינטרוול לתוך גבולות הסדר; null אם אין שארית חיובית. */
function clampToSeder(i: Interval, seder: SederBounds): Interval | null {
  const startSec = Math.max(i.startSec, seder.startSec)
  const endSec = Math.min(i.endSec, seder.endSec)
  return endSec > startSec ? { startSec, endSec } : null
}

/**
 * כל הפערים הפנויים בתוך טווח הסדר (raw, ללא כיווץ) - חופשיים מנוכחות
 * (זוג פתוח נתפס עד סוף-הסדר) ומכל תקופות האונס (כולל rejected). ממוין לפי התחלה.
 */
function freeGaps(row: AttendanceRow, seder: SederBounds): Interval[] {
  const intervals = occupiedIntervals(row, seder)
    .map((i) => clampToSeder(i, seder))
    .filter((i): i is Interval => i !== null)
    .sort((a, b) => a.startSec - b.startSec)

  const gaps: Interval[] = []
  let cursor = seder.startSec
  for (const i of intervals) {
    if (i.startSec > cursor) gaps.push({ startSec: cursor, endSec: i.startSec })
    cursor = Math.max(cursor, i.endSec)
  }
  if (cursor < seder.endSec) gaps.push({ startSec: cursor, endSec: seder.endSec })
  return gaps
}

/**
 * מכווץ פער כך שלא ינשק לשכן (כלל ה-inclusive של השרת): קצה שאינו גבול-הסדר
 * מורחק ביחידה. מחזיר null אם אחרי הכיווץ אין שארית חיובית (פער זעיר).
 */
function shrinkGapInterior(gap: Interval, seder: SederBounds): Interval | null {
  const startSec =
    gap.startSec > seder.startSec ? gap.startSec + SUGGEST_UNIT_SEC : gap.startSec
  const endSec =
    gap.endSec < seder.endSec ? gap.endSec - SUGGEST_UNIT_SEC : gap.endSec
  return endSec > startSec ? { startSec, endSec } : null
}

/** הפערים הראויים-לדיווח: פנימיים (לא נושקים לשכן) ובעלי שארית חיובית, ממוינים. */
function reportableGaps(row: AttendanceRow, seder: SederBounds): Interval[] {
  return freeGaps(row, seder)
    .map((g) => shrinkGapInterior(g, seder))
    .filter((g): g is Interval => g !== null)
}

/**
 * ברירת-המחדל ל"הוסף כניסה": הפער הראוי-לדיווח האחרון (הכניסה החדשה ביותר).
 * הערכים פנימיים - השרת יקבל אותם. null אם אין פער ראוי.
 */
export function suggestedEntryDefault(
  row: AttendanceRow,
  seder: SederBounds,
): { entrySec: number; exitSec: number } | null {
  const gaps = reportableGaps(row, seder)
  if (gaps.length === 0) return null
  const last = gaps[gaps.length - 1]
  return { entrySec: last.startSec, exitSec: last.endSec }
}

/**
 * ברירת-המחדל לאונס: הפער הראוי-לדיווח הראשון. null אם אין פער ראוי.
 */
export function suggestedOnesDefault(
  row: AttendanceRow,
  seder: SederBounds,
): { fromSec: number; toSec: number } | null {
  const gaps = reportableGaps(row, seder)
  if (gaps.length === 0) return null
  const first = gaps[0]
  return { fromSec: first.startSec, toSec: first.endSec }
}

/**
 * קצה הפער שמכיל את `entrySec`: התחלת-הפריט-התפוס-הבא פחות יחידה, או סוף-הסדר
 * אם אין פריט אחרי. לחישוב ריאקטיבי של היציאה המוצעת כשעורכים את הכניסה,
 * וגם לסגירת כניסה פתוחה.
 */
export function computeSuggestedExit(
  row: AttendanceRow,
  seder: SederBounds,
  entrySec: number,
): number {
  let nextStart = seder.endSec
  for (const e of row.events) {
    if (e.entry_time == null) continue
    const s = timeToSeconds(e.entry_time)
    if (s > entrySec && s < nextStart) nextStart = s
  }
  for (const p of row.ones?.periods ?? []) {
    const s = timeToSeconds(p.absent_from)
    if (s > entrySec && s < nextStart) nextStart = s
  }
  return nextStart < seder.endSec ? nextStart - SUGGEST_UNIT_SEC : seder.endSec
}

/**
 * מכונת-המצבים של דיווח נוכחות/אונס (סעיפים 0.1/0.3 בתכנית-האב).
 * מקור-אמת אחד שנצרך ע"י הטפסים ושיקוף החפיפה.
 */
export function getReportingState(
  row: AttendanceRow,
  seder: SederBounds,
): ReportingState {
  const openEntry = findOpenEntry(row)
  const hasReportableGap = reportableGaps(row, seder).length > 0
  return {
    openEntry,
    canReportEntry: !openEntry && hasReportableGap,
    canReportExit: !!openEntry,
    canReportOnes: hasReportableGap,
    entryBlockReason: openEntry
      ? BLOCK_OPEN_ENTRY
      : hasReportableGap
        ? null
        : BLOCK_FULL_ENTRY,
    onesBlockReason: hasReportableGap ? null : BLOCK_FULL_ONES,
  }
}

/**
 * אירוע-יום מאוחד: זוג-נוכחות או תקופת-אונס, בתצוגה אחת ממוינת-לפי-זמן.
 * discriminated union לפי `kind` - כל צרכן מרנדר את הרכיב המתאים.
 */
export type UnifiedEvent =
  | { kind: 'attendance'; pair: AttendanceEventPair }
  | { kind: 'ones'; period: OnesPeriod }

/** מפתח-המיון של אירוע: שניית-ההתחלה (כניסה לזוג, absent_from לאונס). */
function unifiedEventStartSec(event: UnifiedEvent): number {
  if (event.kind === 'attendance') {
    const { entry_time, exit_time } = event.pair
    if (entry_time != null) return timeToSeconds(entry_time)
    if (exit_time != null) return timeToSeconds(exit_time)
    return Number.MAX_SAFE_INTEGER
  }
  return timeToSeconds(event.period.absent_from)
}

/**
 * ממפה+ממיין את זוגות-הנוכחות ותקופות-האונס של השורה לרשימה אחת ממוינת-לפי-זמן.
 * פונקציה טהורה (מיפוי+מיון בלבד) - בלי שכפול כלל-החפיפה. כוללת את **כל**
 * הפריטים (כולל אונס rejected), כמו שהרשימות הנפרדות הציגו. שובר-שוויון יציב
 * לפי סדר-המקור (זוגות לפני אונסים באותה שנייה).
 */
export function buildUnifiedEvents(row: AttendanceRow): UnifiedEvent[] {
  const events: UnifiedEvent[] = [
    ...row.events.map((pair): UnifiedEvent => ({ kind: 'attendance', pair })),
    ...(row.ones?.periods ?? []).map((period): UnifiedEvent => ({ kind: 'ones', period })),
  ]
  return events
    .map((event, index) => ({ event, index, startSec: unifiedEventStartSec(event) }))
    .sort((a, b) => a.startSec - b.startSec || a.index - b.index)
    .map((e) => e.event)
}
