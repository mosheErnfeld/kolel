import { useCallback } from 'react'
import {
  useReportOnesMutation,
  useUpdateOnesMutation,
  useDeleteOnesMutation,
} from '../react-query/attendance'
import type { ReportOnesPayload, UpdateOnesPayload } from '../types/attendance.type'

/**
 * בעלים-יחיד של שלוש פעולות-האונס (create/update/delete), במבנה התואם
 * usePairActions. חושף עוטפים דקים (Promise<void>) + מצב-טעינה אחיד.
 *
 * בידוד-השגיאות נעשה ב-useDrawerEditor: שגיאות-הטופס דרך status.create/update,
 * ושגיאת-הפעולה-המיידית ב-slot יחיד (immediate) המזוהה לפי onesId - כדי לא
 * לדלוף בין כרטיסים פתוחים במקביל.
 */
export function useOnesActions() {
  const createMutation = useReportOnesMutation()
  const updateMutation = useUpdateOnesMutation()
  const deleteMutation = useDeleteOnesMutation()

  const create = useCallback(
    async (payload: ReportOnesPayload): Promise<void> => {
      await createMutation.mutateAsync(payload)
    },
    [createMutation],
  )

  const update = useCallback(
    async (id: number, patch: UpdateOnesPayload): Promise<void> => {
      await updateMutation.mutateAsync({ id, patch })
    },
    [updateMutation],
  )

  const remove = useCallback(
    async (id: number): Promise<void> => {
      await deleteMutation.mutateAsync(id)
    },
    [deleteMutation],
  )

  const reset = useCallback(() => {
    createMutation.reset()
    updateMutation.reset()
    deleteMutation.reset()
    // mutations refs are stable
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return {
    create,
    update,
    delete: remove,
    reset,
    status: {
      create: { isPending: createMutation.isPending, error: createMutation.error },
      update: { isPending: updateMutation.isPending, error: updateMutation.error },
      delete: { isPending: deleteMutation.isPending, error: deleteMutation.error },
    },
  }
}
