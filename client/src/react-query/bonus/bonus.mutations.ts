import { useMutation } from '@tanstack/react-query'
import { reportBonus, removeBonus } from '../../api/bonusApi'
import { useInvalidateAttendance } from '../attendance'
import type { ReportBonusPayload, RemoveBonusPayload } from '../../types/bonus.type'
import type { ApiError } from '../../api/apiError'

export function useReportBonusMutation() {
  const invalidateAttendance = useInvalidateAttendance()
  return useMutation<void, ApiError, ReportBonusPayload>({
    mutationFn: reportBonus,
    onSuccess: invalidateAttendance,
  })
}

export function useRemoveBonusMutation() {
  const invalidateAttendance = useInvalidateAttendance()
  return useMutation<void, ApiError, RemoveBonusPayload>({
    mutationFn: removeBonus,
    onSuccess: invalidateAttendance,
  })
}
