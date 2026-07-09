import axiosClient from './axiosClient'
import type {
  AuthorizedPhone,
  PhoneAuthorizationGrant,
  CreateAuthorizedPhonePayload,
  UpdateAuthorizedPhonePayload,
  CreateGrantPayload,
  UpdateGrantPayload,
  PhoneUsage,
} from '../types/authorizedPhone.type'

export async function getAuthorizedPhones(): Promise<AuthorizedPhone[]> {
  const { data } = await axiosClient.get<AuthorizedPhone[]>('/authorized-phones')
  return data
}

export async function createAuthorizedPhone(
  payload: CreateAuthorizedPhonePayload,
): Promise<AuthorizedPhone> {
  const { data } = await axiosClient.post<AuthorizedPhone>('/authorized-phones', payload)
  return data
}

export async function updateAuthorizedPhone(
  id: number,
  payload: UpdateAuthorizedPhonePayload,
): Promise<AuthorizedPhone> {
  const { data } = await axiosClient.put<AuthorizedPhone>(`/authorized-phones/${id}`, payload)
  return data
}

export async function getAuthorizedPhoneUsage(id: number): Promise<PhoneUsage> {
  const { data } = await axiosClient.get<PhoneUsage>(`/authorized-phones/${id}/usage`)
  return data
}

export async function deleteAuthorizedPhone(
  id: number,
): Promise<{ deleted: true; id: number }> {
  const { data } = await axiosClient.delete<{ deleted: true; id: number }>(
    `/authorized-phones/${id}`,
  )
  return data
}

export async function getGrants(phoneId: number): Promise<PhoneAuthorizationGrant[]> {
  const { data } = await axiosClient.get<PhoneAuthorizationGrant[]>(
    `/authorized-phones/${phoneId}/grants`,
  )
  return data
}

export async function createGrant(
  phoneId: number,
  payload: CreateGrantPayload,
): Promise<PhoneAuthorizationGrant> {
  const { data } = await axiosClient.post<PhoneAuthorizationGrant>(
    `/authorized-phones/${phoneId}/grants`,
    payload,
  )
  return data
}

export async function updateGrant(
  phoneId: number,
  grantId: number,
  payload: UpdateGrantPayload,
): Promise<PhoneAuthorizationGrant> {
  const { data } = await axiosClient.put<PhoneAuthorizationGrant>(
    `/authorized-phones/${phoneId}/grants/${grantId}`,
    payload,
  )
  return data
}

export async function deleteGrant(phoneId: number, grantId: number): Promise<void> {
  await axiosClient.delete(`/authorized-phones/${phoneId}/grants/${grantId}`)
}
