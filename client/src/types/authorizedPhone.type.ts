export type AuthorizedPhone = {
  id: number
  phone: string
  description: string | null
  created_at: string
  created_by: number | null
  created_by_first_name: string | null
  created_by_last_name: string | null
  updated_at: string
  updated_by: number | null
  effective_grant_id: number | null
  effective_grant_valid_from: string | null
  effective_grant_expires_at: string | null
  grant_created_by_first_name: string | null
  grant_created_by_last_name: string | null
}

export type PhoneAuthorizationGrant = {
  id: number
  phone_id: number
  valid_from: string
  expires_at: string | null
  created_at: string
  created_by: number | null
  created_by_first_name: string | null
  created_by_last_name: string | null
}

export type CreateAuthorizedPhonePayload = {
  phone: string
  description?: string
}

export type UpdateAuthorizedPhonePayload = {
  phone?: string
  description?: string
}

export type PhoneUsage = {
  has_usage: boolean
}

/** זמני grant ל-API: T-form שעון-קיר ישראל `YYYY-MM-DDTHH:MM` (לא ISO instant). */
export type CreateGrantPayload = {
  expires_at?: string | null
  valid_from?: string | null
}

export type UpdateGrantPayload = {
  /** T-form שעון-קיר ישראל; רק ל-grant עתידי */
  valid_from?: string
  /** T-form; מותר בעבר לניתוק מיידי; null = קבוע */
  expires_at?: string | null
}

/**
 * Payload שנשלח מ-AuthorizedPhoneAddModal ל-ManagementPage.
 * מאחד הוספת מספר קיים עם הוספת מספר חדש.
 */
export type AddPhonePayload =
  | { existingPhoneId: number; expires_at: string | null; valid_from?: string }
  | { newPhone: string; description?: string; expires_at: string | null; valid_from?: string }
