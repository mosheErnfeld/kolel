import axiosClient from './axiosClient'
import type {
  BonusType,
  CreateBonusTypePayload,
  UpdateBonusTypePayload,
  ReplaceOptionsPayload,
  ReplaceSedarimPayload,
  DeleteBonusTypeResult,
} from '../types/bonusType.type'

export async function getBonusTypes(): Promise<BonusType[]> {
  const { data } = await axiosClient.get<BonusType[]>('/bonus-types')
  return data
}

export async function getBonusType(id: number): Promise<BonusType> {
  const { data } = await axiosClient.get<BonusType>(`/bonus-types/${id}`)
  return data
}

export async function createBonusType(payload: CreateBonusTypePayload): Promise<BonusType> {
  const { data } = await axiosClient.post<BonusType>('/bonus-types', payload)
  return data
}

export async function updateBonusType(
  id: number,
  payload: UpdateBonusTypePayload,
): Promise<BonusType> {
  const { data } = await axiosClient.put<BonusType>(`/bonus-types/${id}`, payload)
  return data
}

export async function deleteBonusType(id: number): Promise<DeleteBonusTypeResult> {
  const { data } = await axiosClient.delete<DeleteBonusTypeResult>(`/bonus-types/${id}`)
  return data
}

export async function replaceBonusTypeOptions(
  id: number,
  payload: ReplaceOptionsPayload,
): Promise<BonusType> {
  const { data } = await axiosClient.put<BonusType>(`/bonus-types/${id}/options`, payload)
  return data
}

export async function replaceBonusTypeSedarim(
  id: number,
  payload: ReplaceSedarimPayload,
): Promise<BonusType> {
  const { data } = await axiosClient.put<BonusType>(`/bonus-types/${id}/sedarim`, payload)
  return data
}
