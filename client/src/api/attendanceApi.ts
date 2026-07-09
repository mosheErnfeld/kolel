import axiosClient from './axiosClient'
import type {
  AttendanceRow,
  AddAttendancePairPayload,
  UpdateAttendancePairPayload,
  ReportOnesPayload,
  UpdateOnesPayload,
  AttendanceSummaryResponse,
  AttendanceExportResponse,
} from '../types/attendance.type'

export async function getAttendance(date: string, sederId: number): Promise<AttendanceRow[]> {
  const { data } = await axiosClient.get<AttendanceRow[]>('/attendance', {
    params: { date, seder_id: sederId },
  })
  return data
}

export async function addAttendancePair(
  payload: AddAttendancePairPayload,
): Promise<{ session_id: number }> {
  const { data } = await axiosClient.post<{ session_id: number }>('/attendance', payload)
  return data
}

export async function updateAttendancePair(
  entryId: number,
  payload: UpdateAttendancePairPayload,
): Promise<{ session_id: number }> {
  const { data } = await axiosClient.put<{ session_id: number }>(
    `/attendance/pairs/${entryId}`,
    payload,
  )
  return data
}

export async function reportOnes(payload: ReportOnesPayload): Promise<{ id: number }> {
  const { data } = await axiosClient.post<{ id: number }>('/attendance/ones', payload)
  return data
}

export async function updateOnes(id: number, patch: UpdateOnesPayload): Promise<void> {
  await axiosClient.patch(`/attendance/ones/${id}`, patch)
}

export async function deleteOnes(id: number): Promise<void> {
  await axiosClient.delete(`/attendance/ones/${id}`)
}

export async function deleteAttendancePair(entryId: number): Promise<void> {
  await axiosClient.delete(`/attendance/pairs/${entryId}`)
}

export async function getAttendanceSummary(
  sederId: number,
  from: string,
  to: string,
): Promise<AttendanceSummaryResponse> {
  const { data } = await axiosClient.get<AttendanceSummaryResponse>('/attendance/summary', {
    params: { seder_id: sederId, from, to },
  })
  return data
}

export async function getAttendanceExport(
  sederId: number,
  from: string,
  to: string,
): Promise<AttendanceExportResponse> {
  const { data } = await axiosClient.get<AttendanceExportResponse>('/attendance/export', {
    params: { seder_id: sederId, from, to },
  })
  return data
}
