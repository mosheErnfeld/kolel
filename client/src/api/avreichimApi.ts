import axiosClient  from './axiosClient'
import type { Avreich, CreateAvreichPayload } from '../types/avreich.type'

export async function getAvreichim(): Promise<Avreich[]> {
  const { data } = await axiosClient.get<Avreich[]>('/avreichim')
  return data
}

export async function getAvreichById(id: string): Promise<Avreich> {
  const { data } = await axiosClient.get<Avreich>(`/avreichim/${id}`)
  return data
}

export async function deleteAvreich(id: number): Promise<void> {
  await axiosClient.delete(`/avreichim/${id}`)
}

export async function createAvreich(payload: CreateAvreichPayload): Promise<unknown> {
  const normalizedPayload = {
    personal_code: payload.personal_code.trim(),
    first_name: payload.first_name.trim(),
    last_name: payload.last_name.trim(),
    id_number: payload.id_number.trim(),
    phone: payload.phone?.trim() ?? '',
    email: payload.email?.trim() ?? '',
    city: payload.city?.trim() ?? '',
    street: payload.street?.trim() ?? '',
    house_number: payload.house_number?.trim() ?? '',
    note: payload.note?.trim() || null,
  }

  const { data } = await axiosClient.post('/avreichim', normalizedPayload)
  return data
}
