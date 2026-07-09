import { useCallback } from 'react'
import {
  useAddAttendancePairMutation,
  useUpdateAttendancePairMutation,
  useDeleteAttendancePairMutation,
} from '../react-query/attendance'
import type { AddAttendancePairPayload, UpdateAttendancePairPayload } from '../types/attendance.type'

/**
 * בעלים-יחיד של שלוש פעולות-הזוג (add/update/delete), במבנה התואם
 * useOnesActions. חושף עוטפים דקים (Promise<void>) + מצב-טעינה/שגיאה אחיד.
 *
 * חולץ מ-usePairActions (שנמחק): מכונת-המצב עברה ל-useDrawerEditor,
 * וכאן נשארה רק צנרת-המוטציות - סימטרי ל-useOnesActions.
 */
export function usePairMutations() {
  const addMutation = useAddAttendancePairMutation()
  const updateMutation = useUpdateAttendancePairMutation()
  const deleteMutation = useDeleteAttendancePairMutation()

  const add = useCallback(
    async (payload: AddAttendancePairPayload): Promise<void> => {
      await addMutation.mutateAsync(payload)
    },
    [addMutation],
  )

  const update = useCallback(
    async (entryId: number, payload: UpdateAttendancePairPayload): Promise<void> => {
      await updateMutation.mutateAsync({ entryId, payload })
    },
    [updateMutation],
  )

  const remove = useCallback(
    async (entryId: number): Promise<void> => {
      await deleteMutation.mutateAsync(entryId)
    },
    [deleteMutation],
  )

  const reset = useCallback(() => {
    addMutation.reset()
    updateMutation.reset()
    deleteMutation.reset()
    // mutations refs are stable
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return {
    add,
    update,
    delete: remove,
    reset,
    status: {
      add: { isPending: addMutation.isPending, error: addMutation.error },
      edit: { isPending: updateMutation.isPending, error: updateMutation.error },
      delete: { isPending: deleteMutation.isPending, error: deleteMutation.error },
    },
  }
}
