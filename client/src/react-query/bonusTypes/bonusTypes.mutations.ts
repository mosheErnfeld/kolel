import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  createBonusType,
  updateBonusType,
  deleteBonusType,
  replaceBonusTypeOptions,
  replaceBonusTypeSedarim,
} from '../../api/bonusTypeApi'
import { bonusTypesKeys } from './bonusTypes.keys'
import { attendanceKeys } from '../attendance/attendance.keys'
import { remindersKeys } from '../reminders/reminders.keys'
import type {
  BonusType,
  CreateBonusTypePayload,
  UpdateBonusTypePayload,
  ReplaceOptionsPayload,
  ReplaceSedarimPayload,
  DeleteBonusTypeResult,
} from '../../types/bonusType.type'
import type { ApiError } from '../../api/apiError'

type UpdateVars = { id: number; payload: UpdateBonusTypePayload }
type ReplaceOptionsVars = { id: number; payload: ReplaceOptionsPayload }
type ReplaceSedarimVars = { id: number; payload: ReplaceSedarimPayload }

function useInvalidateBonusTypesAndAttendance() {
  const queryClient = useQueryClient()
  return async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: bonusTypesKeys.all }),
      queryClient.invalidateQueries({ queryKey: attendanceKeys.all }),
      // create/delete של bonus_type משפיעים על reminder_streams בטרנזקציה בשרת
      // (FK RESTRICT + יצירת stream אוטומטית ל-weekly/monthly).
      // ביטול כאן מבטיח שטאב התזכורות יציג נתונים עדכניים מיד.
      queryClient.invalidateQueries({ queryKey: remindersKeys.all }),
    ])
  }
}

export function useCreateBonusTypeMutation() {
  const invalidate = useInvalidateBonusTypesAndAttendance()
  return useMutation<BonusType, ApiError, CreateBonusTypePayload>({
    mutationFn: createBonusType,
    onSuccess: invalidate,
  })
}

export function useUpdateBonusTypeMutation() {
  const invalidate = useInvalidateBonusTypesAndAttendance()
  return useMutation<BonusType, ApiError, UpdateVars>({
    mutationFn: ({ id, payload }) => updateBonusType(id, payload),
    onSuccess: invalidate,
  })
}

export function useDeleteBonusTypeMutation() {
  const invalidate = useInvalidateBonusTypesAndAttendance()
  return useMutation<DeleteBonusTypeResult, ApiError, number>({
    mutationFn: deleteBonusType,
    onSuccess: invalidate,
  })
}

export function useReplaceBonusTypeOptionsMutation() {
  const invalidate = useInvalidateBonusTypesAndAttendance()
  return useMutation<BonusType, ApiError, ReplaceOptionsVars>({
    mutationFn: ({ id, payload }) => replaceBonusTypeOptions(id, payload),
    onSuccess: invalidate,
  })
}

export function useReplaceBonusTypeSedarimMutation() {
  const invalidate = useInvalidateBonusTypesAndAttendance()
  return useMutation<BonusType, ApiError, ReplaceSedarimVars>({
    mutationFn: ({ id, payload }) => replaceBonusTypeSedarim(id, payload),
    onSuccess: invalidate,
  })
}
