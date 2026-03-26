import  axiosClient  from './axiosClient'
import type { SederWithDetails } from '../types/seder.type'

export async function getSedarimWithDetails(): Promise<SederWithDetails[]> {
  const { data } = await axiosClient.get<SederWithDetails[]>('/sedarim')
  return data
}
