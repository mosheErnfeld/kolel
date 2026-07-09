import axiosClient from './axiosClient'
import type { ReportBonusPayload, RemoveBonusPayload } from '../types/bonus.type'

export async function reportBonus(payload: ReportBonusPayload): Promise<void> {
  await axiosClient.post('/bonus-reports', payload)
}

export async function removeBonus(payload: RemoveBonusPayload): Promise<void> {
  await axiosClient.delete('/bonus-reports', { data: payload })
}
