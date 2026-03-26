export type Avreich = {
  id: number
  personal_code: string
  first_name: string
  last_name: string
  id_number: string
  phone: string
  email: string
  city: string
  street: string
  house_number: string
  note: string | null
}

export type CreateAvreichPayload = {
  personal_code: string
  first_name: string
  last_name: string
  id_number: string
  phone?: string
  email?: string
  city?: string
  street?: string
  house_number?: string
  note?: string
}
