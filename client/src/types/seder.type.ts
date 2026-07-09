export type SederSummary = {
  id: number
  name: string
  start_time: string
  end_time: string
  is_active: number
  description: string | null
  avreichim_count: number
}

export type SederPolicy = {
  id: number
  seder_id: number
  phone_window_before_minutes: number
  phone_window_after_minutes: number
  is_active: number
  created_at?: string
  updated_at?: string
  updated_by?: number | null
}

export type SederDetail = {
  id: number
  name: string
  start_time: string
  end_time: string
  is_active: number
  description: string | null
  created_at: string
  updated_at: string
  updated_by: number | null
  policy: SederPolicy | null
}

export type SederLinkedAvreich = {
  id: number
  personal_code: string
  first_name: string
  last_name: string
  is_active: number
  effective_period_valid_from: string | null
  effective_period_valid_to: string | null
  assignment_id: number
  valid_from: string
  valid_to: string | null
}

export type CreateSederPayload = {
  name: string
  start_time: string
  end_time: string
  description?: string
  is_active?: number
}

export type UpdateSederPayload = {
  name: string
  start_time: string
  end_time: string
  description?: string
  is_active: number
}

export type UpsertSederPolicyPayload = {
  phone_window_before_minutes: number
  phone_window_after_minutes: number
  is_active: number
}

export type AssignAvreichPayload = {
  avreich_id: number
  valid_from?: string
}

export type UnassignAvreichPayload = {
  valid_to?: string
}

export type UpdateAssignmentPayload = {
  valid_from?: string
  valid_to?: string | null
}

export type ReactivateAvreichPayload = {
  valid_from?: string
}

export type AssignAvreichResponse = {
  id: number
  valid_from: string
}

export type UnassignAvreichResponse = {
  valid_to: string
}

export type UpdateAssignmentResponse = {
  id: number
  valid_from: string
  valid_to: string | null
}
