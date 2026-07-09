import axiosClient  from './axiosClient'
import { bulkRequestConfig } from './bulkRequestConfig'
import type {
  Avreich,
  AvreichDetail,
  BulkCreateAvreichimPayload,
  BulkImportResult,
  CancelActivationResult,
  CancelDeactivationResult,
  CreateAvreichPayload,
  DeactivateAvreichPayload,
  DeactivateAvreichResult,
  ReactivateAvreichPayload,
  ReactivateAvreichResult,
  UpdateAvreichPayload,
} from '../types/avreich.type'

export async function getAvreichim({
  includeInactive,
}: { includeInactive?: boolean } = {}): Promise<Avreich[]> {
  const { data } = await axiosClient.get<Avreich[]>('/avreichim', {
    params: includeInactive ? { include_inactive: true } : undefined,
  })
  return data
}

export async function getAvreichById(id: string): Promise<AvreichDetail> {
  const { data } = await axiosClient.get<AvreichDetail>(`/avreichim/${id}`)
  return data
}

export async function deactivateAvreich(
  id: number,
  payload: DeactivateAvreichPayload = {},
): Promise<DeactivateAvreichResult> {
  const { data } = await axiosClient.delete<DeactivateAvreichResult>(`/avreichim/${id}`, {
    data: payload,
  })
  return data
}

export async function reactivateAvreich(
  id: number,
  payload: ReactivateAvreichPayload = {},
): Promise<ReactivateAvreichResult> {
  const { data } = await axiosClient.post<ReactivateAvreichResult>(
    `/avreichim/${id}/reactivate`,
    payload,
  )
  return data
}

export async function cancelDeactivation(id: number): Promise<CancelDeactivationResult> {
  const { data } = await axiosClient.post<CancelDeactivationResult>(
    `/avreichim/${id}/cancel-deactivation`,
  )
  return data
}

export async function cancelActivation(id: number): Promise<CancelActivationResult> {
  const { data } = await axiosClient.post<CancelActivationResult>(
    `/avreichim/${id}/cancel-activation`,
  )
  return data
}

export async function createAvreich(payload: CreateAvreichPayload): Promise<unknown> {
  const { data } = await axiosClient.post('/avreichim', payload)
  return data
}

export async function updateAvreich(id: number, payload: UpdateAvreichPayload): Promise<Avreich> {
  const { data } = await axiosClient.put<Avreich>(`/avreichim/${id}`, payload)
  return data
}

export async function bulkCreateAvreichim(
  payload: BulkCreateAvreichimPayload,
): Promise<BulkImportResult> {
  const { data } = await axiosClient.post<BulkImportResult>(
    '/avreichim/bulk',
    payload,
    bulkRequestConfig,
  )
  return data
}
