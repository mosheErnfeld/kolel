import type { AttendanceBonuses, BonusAvailable, BonusReported, BonusValueType } from './bonus.type'

export type { BonusAvailable, BonusOption, BonusReported, BonusValueType, AttendanceBonuses } from './bonus.type'

/** גבולות סדר כשעות (HH:MM:SS) - לטפסים ו-timeline ב-drawer. */
export type SederTimeRange = { start_time: string; end_time: string }

/** סדר עם שם - לכותרת ה-drawer ול-props שמעבירים גם name. */
export type SederInfo = SederTimeRange & { name: string }

export type AttendanceEventPair = {
  entry_id: number | null
  entry_time: string | null
  entry_source: 'phone' | 'manual' | 'auto' | null
  /** הערה חופשית החיה על אירוע-הכניסה (attendance_events.note). */
  entry_note: string | null
  exit_id: number | null
  exit_time: string | null
  exit_source: 'phone' | 'manual' | 'auto' | null
  duration_seconds: number | null
}

export type OnesSource = 'phone' | 'manual'

export type OnesPeriod = {
  id: number
  ones_type: 'regular' | 'partial'
  absent_from: string
  absent_to: string
  reason: string | null
  status: 'pending' | 'approved' | 'rejected'
  form_submitted: boolean
  source_method: OnesSource
  reported_at: string
  reported_by_name: string | null
  phone_label: string | null
  reviewed_by_name: string | null
  reviewed_at: string | null
}

export type OnesInfo = {
  periods: OnesPeriod[]
}

export type AttendanceRow = {
  avreich_id: number
  first_name: string
  last_name: string
  session_id: number | null
  status: 'present' | 'partial' | 'absent' | 'ones_regular' | 'ones_partial' | 'not_assigned'
  arrived_on_time: boolean | null
  stayed_to_end: boolean | null
  total_seconds: number | null
  note: string | null
  events: AttendanceEventPair[]
  bonuses: AttendanceBonuses
  ones: OnesInfo | null
}

export type AddAttendancePairPayload = {
  avreich_id: number
  seder_id: number
  date: string
  entry_time: string
  exit_time?: string
  note?: string
  entry_note?: string | null
}

export type UpdateAttendancePairPayload = {
  entry_time: string
  exit_time?: string
  entry_note?: string | null
}

export type ReportOnesPayload = {
  avreich_id: number
  seder_id: number
  date: string
  ones_type: 'regular' | 'partial'
  absent_from: string
  absent_to: string
  reason?: string | null
}

export type UpdateOnesPayload = {
  ones_type?: 'regular' | 'partial'
  absent_from?: string
  absent_to?: string
  reason?: string | null
  status?: 'approved' | 'rejected'
  form_submitted?: boolean
}

export type PairFormValues = {
  entry_time: string
  exit_time: string
  entry_note: string
}

/** סוג-הישות הנערכת ב-drawer - מבחין בין זוג-נוכחות לתקופת-אונס במכונת-המצב המאוחדת. */
export type EditorKind = 'attendance' | 'ones'

/**
 * מצב-העריכה היחיד של ה-drawer (single-editor invariant). מתויג-`kind` כדי
 * לאחד זוגות ואונסים תחת מקור-אמת אחד: בכל רגע פתוח לכל היותר עורך אחד.
 */
export type ActiveAction =
  | { type: 'none' }
  | { type: 'adding'; kind: EditorKind }
  | { type: 'editing'; kind: EditorKind; id: number }
  | { type: 'deleting'; kind: EditorKind; id: number }
  // שער-אישור-אונס ללא טופס-שנמסר (ones בלבד): פאנל-אישור-inline בכרטיס.
  | { type: 'confirming-approve'; id: number }

export type AttendanceDaySummary = {
  date: string
  status: AttendanceRow['status']
  auto_exit: boolean
  ones_pending: boolean
}

export type AssignmentPeriod = {
  valid_from: string
  valid_to: string | null
}

export type AttendanceAvreichSummary = {
  avreich_id: number
  first_name: string
  last_name: string
  days: AttendanceDaySummary[]
  totals: {
    present: number
    partial: number
    absent: number
    ones_regular: number
    ones_partial: number
    not_assigned: number
    total: number
    auto_exit_days: number
    auto_exit_dates: string[]
    exceptions_to_handle: number
    exceptions_pending: number
    exceptions_missing_form: number
    first_exception_date: string | null
  }
  assignment_periods: AssignmentPeriod[]
  /** דיווחי בונוסים יומיים מקובצים לפי תאריך (YYYY-MM-DD → דיווחים) */
  daily_bonus_reports: Record<string, BonusReported[]>
  /** דיווחי בונוסים שבועיים — שטוח, הלקוח מסנן לפי שבוע נוכחי על פי הקטלוג */
  weekly_bonus_reports: BonusReported[]
  /** דיווחי בונוסים חודשיים — שטוח, לתקופה החודשית המבוקשת */
  monthly_bonus_reports: BonusReported[]
}

export type BonusesCatalog = {
  daily: BonusAvailable[]
  weekly: BonusAvailable[]
  monthly: BonusAvailable[]
}

export type AttendanceSummaryResponse = {
  avreichim: AttendanceAvreichSummary[]
  dates: string[]
  bonuses_catalog: BonusesCatalog
}

/** עמודת בונוס דינמית בדוח הייצוא (מקטלוג הבונוסים היומיים של הסדר). */
export type AttendanceExportBonusColumn = {
  code: string
  name: string
  value_type: BonusValueType
}

export type ExportRowKind = 'attendance' | 'ones' | 'absent'

export type ExportStatusCode =
  | 'present'
  | 'partial'
  | 'absent'
  | 'ones_pending_form'
  | 'ones_pending_approval'
  | 'ones_approved'
  | 'ones_rejected'

/**
 * שורת דוח ייצוא - כל השדות מפורמטים-לתצוגה בשרת (עברית/✓/תווית).
 * `bonuses` ממופה לפי `code` של `AttendanceExportBonusColumn`.
 */
export type AttendanceExportRow = {
  date: string
  name: string
  status: string
  arrived_on_time: string
  stayed_to_end: string
  entry_time: string
  exit_time: string
  duration: string
  note: string
  bonuses: Record<string, string>
  avreich_id: number
  personal_code: string
  row_kind: ExportRowKind
  status_code: ExportStatusCode
  auto_exit: boolean
}

export type AttendanceExportResponse = {
  seder_name: string
  from: string
  to: string
  bonus_columns: AttendanceExportBonusColumn[]
  rows: AttendanceExportRow[]
}

/** מזהי עמודות הניתנות לסידור/הסתרה. תאריך ושם קבועות - לא כאן בכוונה. */
export type ExportColumnId =
  | 'avreich_id'
  | 'personal_code'
  | 'status'
  | 'arrived_on_time'
  | 'stayed_to_end'
  | 'entry_time'
  | 'exit_time'
  | 'duration'
  | 'note'
  | `bonus:${string}`

/**
 * שמונה דליים **זרים ומכסים** - כל שורת ייצוא נופלת בדיוק באחד.
 * `auto_exit` קודם ל-`present`/`partial`/`absent`: שורת נוכחות שנסגרה אוטומטית
 * שייכת לו ולא להם (עמודת `סטטוס` בקובץ אינה משתנה מכך).
 * `כל אילוץ` ו-`ממתינים לטיפול` הם בקרות UI בלבד ואינם דליים - במכוון לא כאן.
 */
export type ExportFilterId =
  | 'present'
  | 'partial'
  | 'absent'
  | 'auto_exit'
  | 'ones_pending_form'
  | 'ones_pending_approval'
  | 'ones_approved'
  | 'ones_rejected'

export type ExportRowScope = 'all_day_rows' | 'matching_rows'
export type ExportSortMode = 'date_name' | 'name_date'

export type ExportColumnConfig = { id: ExportColumnId; visible: boolean }

export type AttendanceExportConfig = {
  /** מסודר לפי סדר-תצוגה. תאריך/שם לא נכללים (קבועים). */
  columns: ExportColumnConfig[]
  /** null = כל האברכים; אחרת רשימת avreich_id שנשארים. */
  avreichFilter: number[] | null
  /** הדליים שנכללים בייצוא. ריק = אין שורות לייצוא (ולא "כל השורות"). */
  eventFilters: ExportFilterId[]
  rowScope: ExportRowScope
  sortMode: ExportSortMode
}
