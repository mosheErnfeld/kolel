import type {
  CalendarDayType,
  CalendarPeriodType,
  CalendarSederSource,
  SederDisplaySource,
  WeekDayKey,
} from '../types/calendar.type'

/** פלטת-צבע קבועה לסדרים; נבחרת לפי colorIndex (מיקום הסדר ברשימה הפעילה). */
export const SEDER_COLORS = [
  'bg-blue-500',
  'bg-emerald-500',
  'bg-amber-500',
  'bg-violet-500',
  'bg-rose-500',
  'bg-cyan-500',
  'bg-lime-500',
  'bg-fuchsia-500',
] as const

export function getSederColor(colorIndex: number): string {
  return SEDER_COLORS[colorIndex % SEDER_COLORS.length]
}

/**
 * מקור-אמת יחיד לצבע-תקופה: tint (רקע-תא), chip (צ'יפ בפס), dot (נקודת-צבע).
 * שלושתם נגזרים מכאן כדי לאכוף קוהרנטיות מבנית - זהות-הצבע של תקופה זהה בכל הצרכנים.
 * זמן = משפחת sky, בין-הזמנים = משפחת amber - בידול חד בין שתי התקופות.
 */
export type PeriodTheme = { tint: string; chip: string; dot: string }

export const PERIOD_THEME: Record<CalendarPeriodType, PeriodTheme> = {
  zman: {
    tint: 'bg-sky-50',
    chip: 'border-sky-200 bg-sky-50 text-sky-800',
    dot: 'bg-sky-500',
  },
  bein_hazmanim: {
    tint: 'bg-amber-50',
    chip: 'border-amber-200 bg-amber-50 text-amber-800',
    dot: 'bg-amber-500',
  },
}

/**
 * יום ללא תקופה (day_type='undefined') - משפחת-צבע נייטרלית (slate) עם מסגרת מקווקוות,
 * כדי לשמור "ענבר = בין הזמנים" חד-משמעי ולא להתבלבל עם התקופה.
 */
export const PERIOD_UNDEFINED_THEME: PeriodTheme = {
  tint: 'border-dashed border-slate-300 bg-slate-50',
  chip: 'border-dashed border-slate-300 bg-slate-50 text-slate-600',
  dot: 'bg-slate-400',
}

/**
 * ערוץ ויזואלי שני ל-no_learning: שכבת-פסים אלכסונית שקופה-למחצה שמונחת מעל גוון-התקופה
 * (לא מחליפה אותו) - כך יום ללא-לימודים בתוך זמן נשאר מזוהה כ"זמן" אך נבדל בבירור מיום-לימוד.
 */
export const NO_LEARNING_HATCH =
  'bg-[repeating-linear-gradient(45deg,transparent,transparent_5px,rgba(15,23,42,0.07)_5px,rgba(15,23,42,0.07)_6px)]'

/** מחלקות מודיפייר לנקודת-סדר לפי מקור. הצבע עצמו מגיע מ-getSederColor. */
export const SEDER_DOT_MODIFIER: Record<CalendarSederSource, string> = {
  pattern: '',
  fallback: '',
  override: 'ring-2 ring-offset-1 ring-(--color-primary)',
  off_pattern: 'ring-2 ring-offset-1 ring-(--color-primary)',
  canceled: 'opacity-30 line-through',
}

export const DAY_TYPE_LABEL: Record<CalendarDayType, string> = {
  learning: 'יום לימוד',
  no_learning: 'אין לימודים',
  undefined: 'לא מוגדר',
}

export const PERIOD_TYPE_LABEL: Record<CalendarPeriodType, string> = {
  zman: 'זמן',
  bein_hazmanim: 'בין הזמנים',
}

export const SEDER_SOURCE_LABEL: Record<SederDisplaySource, string> = {
  pattern: 'קבוע',
  fallback: 'קבוע',
  override: 'שעות מותאמות',
  off_pattern: 'שעות מותאמות',
  canceled: 'בוטל היום',
  not_operating: 'לא מתקיים',
}

/** סדר וקיצור-תצוגה של ימי השבוע, מותאם לעמודות `seder_activity_patterns` (sun..sat). */
export const WEEK_DAY_ORDER: WeekDayKey[] = [
  'sun',
  'mon',
  'tue',
  'wed',
  'thu',
  'fri',
  'sat',
]

export const WEEK_DAY_LABEL: Record<WeekDayKey, string> = {
  sun: 'א׳',
  mon: 'ב׳',
  tue: 'ג׳',
  wed: 'ד׳',
  thu: 'ה׳',
  fri: 'ו׳',
  sat: 'ש׳',
}
