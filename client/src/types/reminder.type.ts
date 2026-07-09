import type { BonusFrequency, BonusScope } from './bonus.type'

export type ReminderStreamKind = 'ones' | 'bonus'
export type ReminderPeriodTarget = 'current' | 'previous'

/**
 * השורה האפקטיבית של זרם תזכורת לתאריך הנוכחי.
 * `null` כאשר אין שורת לוח בטווח (UI מציג אזהרה "אין הגדרת לוח").
 *
 * אחרי refactor 6.x — `period_target` חי כעת ברמת השורה (לא על הזרם).
 * ה-id של השורה הוא `effective_from` (זהות) + `period_target` הוא חלק מהכלל.
 */
export type EffectiveSchedule = {
  id: number
  effective_from: string
  reminder_day: number
  period_target: ReminderPeriodTarget
  note: string | null
  is_effective: true
} | null

/**
 * Snapshot של ה-bonus הקשור לזרם (מגיע מ-JOIN בשרת).
 * `null` כאשר `stream_kind === 'ones'`.
 */
export type ReminderBonusSnapshot = {
  id: number
  code: string
  name: string
  frequency: BonusFrequency
  scope: BonusScope
}

/**
 * אחרי refactor 6.x — `period_target` הוסר מ-stream וחי על שורת הלוח
 * (ראה `effective_schedule.period_target` או `ReminderScheduleEntry.period_target`).
 */
export type ReminderStream = {
  id: number
  stream_kind: ReminderStreamKind
  bonus_type_id: number | null
  bonus: ReminderBonusSnapshot | null
  enabled: boolean
  created_at: string
  updated_at: string
  effective_schedule: EffectiveSchedule
}

export type ReminderScheduleEntry = {
  id: number
  stream_id: number
  effective_from: string
  reminder_day: number
  period_target: ReminderPeriodTarget
  note: string | null
  updated_by: number | null
  updated_by_name: string | null
  created_at: string
  updated_at: string
  is_effective: boolean
}

export type ScheduleListResponse = {
  stream_id: number
  schedule: ReminderScheduleEntry[]
}

/**
 * אחרי refactor 6.x — אין יותר `period_target` ברמת הזרם.
 * עריכת תקופה נעשית פר-שורת לוח דרך `UpdateScheduleEntryPayload`.
 */
export type UpdateStreamPayload = {
  enabled?: boolean
}

export type CreateScheduleEntryPayload = {
  effective_from: string
  reminder_day: number
  period_target: ReminderPeriodTarget
  note?: string
}

/**
 * השרת חוסם שינוי `effective_from` (זהות השורה — ראה `reminder.service.updateScheduleEntry`).
 * מותר לעדכן `reminder_day`, `note`, ו-`period_target`.
 */
export type UpdateScheduleEntryPayload = {
  reminder_day?: number
  note?: string
  period_target?: ReminderPeriodTarget
}
