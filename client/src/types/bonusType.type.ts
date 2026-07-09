import type { BonusFrequency, BonusScope, BonusValueType } from './bonus.type'
import type { EffectiveSchedule, ReminderPeriodTarget } from './reminder.type'

export type BonusTypeOptionAdmin = {
  id: number
  value: string
  label: string
  display_order: number
  is_active: boolean
}

/**
 * סיכום ה-reminder הקשור לבונוס. מגיע רק מ-`GET /api/bonus-types/:id`.
 * `null` כאשר ל-bonus אין stream (daily/one_time, או weekly/monthly לפני שנוצר).
 *
 * אחרי refactor 6.x — `period_target` הוסר מרמת ה-summary; הוא חי על
 * `effective_schedule.period_target` (פר-שורת לוח).
 */
export type BonusTypeReminderSummary = {
  stream_id: number
  enabled: boolean
  effective_schedule: EffectiveSchedule
}

export type BonusType = {
  id: number
  code: string
  name: string
  description: string | null
  frequency: BonusFrequency
  scope: BonusScope
  value_type: BonusValueType
  display_order: number
  is_active: boolean
  created_at: string
  updated_at: string
  updated_by: number | null
  options: BonusTypeOptionAdmin[]
  sedarim_ids: number[]
  /**
   * מספר דיווחים קיימים לסוג זה. מגיע רק מ-GET /:id (לא מ-list).
   * משמש את ה-UI להחלטות disabled fields (frequency/scope/value_type) ולמסר
   * hard vs soft delete לפני אישור.
   */
  reports_count?: number
  /**
   * רשימת seder_id-ים שיש להם דיווחים לבונוס הזה. מגיע רק מ-GET /:id (לא מ-list).
   * משמש את ה-UI כדי להציג תג "יש דיווחים" ולהזהיר לפני שמירת שיוך שיגרום ל-soft-deactivate.
   */
  sedarim_with_reports?: number[]
  /**
   * סיכום ה-reminder המקושר לבונוס. מגיע רק מ-`GET /:id` (לא מ-list).
   * `null` עבור daily/one_time/weekly-without-stream.
   */
  reminder?: BonusTypeReminderSummary | null
}

/**
 * מיקום ביחס לרשימת הבונוסים הקיימת. השרת מבצע רינדור 0..n-1 לכל הבונוסים
 * אחרי החלת ה-position כדי לשמור על display_order רציף.
 */
export type BonusTypePosition =
  | { type: 'start' }
  | { type: 'end' }
  | { type: 'after'; after_id: number }

export type BonusTypeOptionInput = {
  value: string
  label: string
  display_order?: number
  is_active?: boolean
}

export type CreateBonusTypePayload = {
  name: string
  frequency: BonusFrequency
  scope: BonusScope
  value_type: BonusValueType
  display_order?: number
  description?: string | null
  is_active?: boolean
  sedarim_ids?: number[]
  options?: BonusTypeOptionInput[]
  /** מיקום יחסי. אם נשלח — השרת יבצע רינדור display_order של כל הבונוסים. */
  position?: BonusTypePosition
  /**
   * שדות reminder אופציונליים — רלוונטיים רק כאשר `frequency` הוא `weekly|monthly`.
   * אם נשלחים, השרת יוצר `reminder_streams` + שורת `reminder_schedule` בטרנזקציה אטומית.
   * Defaults בשרת: enabled=true, reminder_day=25 (חודשי) / 4 (שבועי), period_target='current'.
   */
  reminder_enabled?: boolean
  reminder_day?: number
  reminder_period_target?: ReminderPeriodTarget
}

export type UpdateBonusTypePayload = Partial<CreateBonusTypePayload>

export type ReplaceOptionsPayload = {
  options: BonusTypeOptionInput[]
}

export type ReplaceSedarimPayload = {
  seder_ids: number[]
}

export type DeleteBonusTypeResult = {
  id: number
  deleted: 'hard' | 'soft'
  reports_count?: number
}

// ─── Form values (RHF) ────────────────────────────────────────────────────────

export type BonusTypeOptionFormValue = {
  /** קיים = יש id; חדש = undefined */
  id?: number
  value: string
  label: string
  display_order: number
  is_active: boolean
}

export type BonusTypeFormValues = {
  name: string
  description: string
  frequency: BonusFrequency
  scope: BonusScope
  value_type: BonusValueType
  /** מיקום יחסי (מחליף את display_order ב-UX) */
  position: BonusTypePosition
  is_active: boolean
  options: BonusTypeOptionFormValue[]
  sedarim_ids: number[]
  /**
   * שדות reminder — תמיד מוגדרים ב-form (גם ל-daily/one_time/weekly).
   * ה-payload conversion מסנן אותם החוצה אם ה-`frequency` לא תומך.
   */
  reminder_enabled: boolean
  reminder_day: number
  reminder_period_target: ReminderPeriodTarget
}
