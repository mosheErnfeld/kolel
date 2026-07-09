import axiosClient from './axiosClient'
import type {
  SederSummary,
  SederDetail,
  SederLinkedAvreich,
  CreateSederPayload,
  UpdateSederPayload,
  UpsertSederPolicyPayload,
  AssignAvreichPayload,
  AssignAvreichResponse,
  UnassignAvreichPayload,
  UnassignAvreichResponse,
  UpdateAssignmentPayload,
  UpdateAssignmentResponse,
  ReactivateAvreichPayload,
} from '../types/seder.type'

export async function getSedarim(): Promise<SederSummary[]> {
  const { data } = await axiosClient.get<SederSummary[]>('/sedarim')
  return data
}

export async function getSeder(id: number): Promise<SederDetail> {
  const { data } = await axiosClient.get<SederDetail>(`/sedarim/${id}`)
  return data
}

export async function getSederAvreichim(
  sederId: number,
  includeHistory = false,
): Promise<SederLinkedAvreich[]> {
  const { data } = await axiosClient.get<SederLinkedAvreich[]>(
    `/sedarim/${sederId}/avreichim`,
    includeHistory ? { params: { include_history: true } } : undefined,
  )
  return data
}


export async function createSeder(payload: CreateSederPayload): Promise<SederDetail> {
  const { data } = await axiosClient.post<SederDetail>('/sedarim', payload)
  return data
}

export async function updateSeder(id: number, payload: UpdateSederPayload): Promise<SederDetail> {
  const { data } = await axiosClient.put<SederDetail>(`/sedarim/${id}`, payload)
  return data
}

export async function deleteSeder(id: number): Promise<void> {
  await axiosClient.delete(`/sedarim/${id}`)
}

export async function upsertSederPolicy(
  sederId: number,
  payload: UpsertSederPolicyPayload,
): Promise<SederDetail> {
  const { data } = await axiosClient.put<SederDetail>(`/sedarim/${sederId}/policy`, payload)
  return data
}

export async function assignAvreich(
  sederId: number,
  payload: AssignAvreichPayload,
): Promise<AssignAvreichResponse> {
  const { data } = await axiosClient.post<AssignAvreichResponse>(
    `/sedarim/${sederId}/avreichim`,
    payload,
  )
  return data
}

export async function unassignAvreich(
  sederId: number,
  avreichId: number,
  payload?: UnassignAvreichPayload,
): Promise<UnassignAvreichResponse> {
  const { data } = await axiosClient.delete<UnassignAvreichResponse>(
    `/sedarim/${sederId}/avreichim/${avreichId}`,
    payload ? { data: payload } : undefined,
  )
  return data
}

export async function updateAssignment(
  sederId: number,
  assignmentId: number,
  payload: UpdateAssignmentPayload,
): Promise<UpdateAssignmentResponse> {
  const { data } = await axiosClient.put<UpdateAssignmentResponse>(
    `/sedarim/${sederId}/avreichim/${assignmentId}`,
    payload,
  )
  return data
}

export async function reactivateAvreich(
  sederId: number,
  avreichId: number,
  payload?: ReactivateAvreichPayload,
): Promise<AssignAvreichResponse> {
  const { data } = await axiosClient.post<AssignAvreichResponse>(
    `/sedarim/${sederId}/avreichim/${avreichId}/reactivate`,
    payload,
  )
  return data
}
