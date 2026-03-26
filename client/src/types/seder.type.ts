export type SederPolicy = {
  id: number
  seder_id: number
  phone_window_before_minutes: number
  phone_window_after_minutes: number
  auto_exit_offset_minutes: number
  is_active: number
  created_at?: string
  updated_at?: string
  updated_by?: number | null
}

export type SederLinkedAvreich = {
  id: number
  personal_code: string
  first_name: string
  last_name: string
  is_active: number
}

export type SederWithDetails = {
  id: number
  name: string
  start_time: string
  end_time: string
  description: string | null
  is_active: number
  created_at: string
  updated_at: string
  updated_by: number | null
  policy: SederPolicy | null
  avreichim: SederLinkedAvreich[]
}
