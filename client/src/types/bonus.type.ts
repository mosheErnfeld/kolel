export type BonusValueType = 'boolean' | 'select'
export type BonusFrequency = 'daily' | 'weekly' | 'monthly' | 'one_time'
export type BonusScope = 'per_avreich' | 'per_seder'

export type BonusOption = {
  value: string
  label: string
}

export type BonusAvailable = {
  code: string
  name: string
  frequency: BonusFrequency
  scope: BonusScope
  value_type: BonusValueType
  display_order: number
  options: BonusOption[]
}

export type BonusReported = {
  bonus_code: string
  value: string | null
}

export type AttendanceBonuses = {
  available: BonusAvailable[]
  reported: BonusReported[]
}

export type ReportBonusPayload = {
  avreich_id: number
  seder_id: number
  date: string
  bonus_code: string
  value?: string | null
}

export type RemoveBonusPayload = {
  avreich_id: number
  bonus_code: string
  date: string
  seder_id?: number
}
