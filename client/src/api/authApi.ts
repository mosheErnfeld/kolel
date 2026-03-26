import type { LoginPayload, LoginResponse, MeResponse } from '../types/auth.type'
import  axiosClient  from './axiosClient'



export async function login(payload: LoginPayload): Promise<LoginResponse> {
  const { data } = await axiosClient.post<LoginResponse>('/auth/login', payload)
  return data
}

export async function getMe(): Promise<MeResponse> {
  const { data } = await axiosClient.get<MeResponse>('/auth/me')
  return data
}

