import type { OnErrorStrategy } from './excelImport.type'

export type Avreich = {
  id: number
  personal_code: string
  first_name: string
  last_name: string
  id_number: string
  phone: string
  phone_2: string
  email: string
  city: string
  street: string
  house_number: string
  note: string | null
  is_active: 0 | 1
  effective_period_valid_from: string | null
  effective_period_valid_to: string | null
}

export type AvreichActivePeriod = {
  id: number
  valid_from: string
  valid_to: string | null
  deactivated_by: number | null
  created_at: string
}

export type AvreichDetail = Avreich & {
  active_periods: AvreichActivePeriod[]
}

export type CreateAvreichPayload = {
  personal_code: string
  first_name: string
  last_name: string
  id_number: string
  phone?: string
  phone_2?: string
  email?: string
  city?: string
  street?: string
  house_number?: string
  note?: string
}

export type UpdateAvreichPayload = CreateAvreichPayload

export type BulkCreateAvreichimPayload = {
  avreichim: CreateAvreichPayload[]
  on_error: OnErrorStrategy
}

export type DeactivateAvreichPayload = {
  deactivated_at?: string
}

export type DeactivateAvreichResult = {
  deactivated_at: string
  closed_assignments: number
  deleted_future_assignments: number
}

export type ReactivateAvreichPayload = {
  valid_from?: string
}

export type ReactivateAvreichResult = {
  valid_from: string
}

export type CancelDeactivationResult = {
  valid_from: string
}

export type CancelActivationResult = {
  canceled: boolean
}

export type { BulkImportResult } from './excelImport.type'
