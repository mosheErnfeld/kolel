import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import type { ApiError } from '../api/apiError'
import {
  calendarQueries,
  useCreatePatternMutation,
  useDeletePatternMutation,
  useUpdatePatternDaysMutation,
} from '../react-query/calendar'
import type {
  PatternDays,
  SederActivityDaysView,
  SederPatternRow,
} from '../types/calendar.type'
import {
  diffPatternDays,
  formatChangeLines,
  formatScheduledChangeLabel,
  selectPendingPatternRow,
} from '../utils/activityDaysHelpers'
import { FALLBACK_PATTERN_DAYS, toPatternDays } from '../utils/calendarHelpers'
import { todayISO } from '../utils/time'

type SaveDaysArgs = {
  days: PatternDays
  effectiveFrom: string
  pendingId: number | null
}

export function useSederActivityDays(sederId: number): {
  view: SederActivityDaysView
  pendingRow: SederPatternRow | null
  saveDays: (args: SaveDaysArgs) => Promise<void>
  cancelPending: (id: number) => Promise<void>
  isSaving: boolean
  saveError: ApiError | null
  isCanceling: boolean
  cancelError: ApiError | null
  resetErrors: () => void
} {
  const patternsQuery = useQuery(
    calendarQueries.patterns({
      includeInactive: true,
      enabled: Number.isInteger(sederId),
    }),
  )
  const createMutation = useCreatePatternMutation()
  const updateMutation = useUpdatePatternDaysMutation()
  const deleteMutation = useDeletePatternMutation()

  const derived = useMemo(() => {
    const group =
      patternsQuery.data?.find((g) => g.seder_id === sederId) ?? null
    const hasSavedPattern = Boolean(group?.effective)
    const currentDays = group?.effective
      ? toPatternDays(group.effective)
      : FALLBACK_PATTERN_DAYS
    const pendingRow = group
      ? selectPendingPatternRow(group.history, todayISO())
      : null
    if (!pendingRow) {
      return {
        view: {
          hasSavedPattern,
          currentDays,
          pendingLabel: null,
          hasPending: false,
        },
        pendingRow: null,
      }
    }
    const diff = diffPatternDays(currentDays, toPatternDays(pendingRow))
    const lines = formatChangeLines(pendingRow.effective_from, diff)
    const pendingLabel =
      lines.length > 0
        ? lines.join('; ')
        : formatScheduledChangeLabel(pendingRow.effective_from)
    return {
      view: {
        hasSavedPattern,
        currentDays,
        pendingLabel,
        hasPending: true,
      },
      pendingRow,
    }
  }, [patternsQuery.data, sederId])

  const saveDays = async ({ days, effectiveFrom, pendingId }: SaveDaysArgs) => {
    if (pendingId != null) {
      await updateMutation.mutateAsync({ id: pendingId, payload: { days } })
      return
    }
    await createMutation.mutateAsync({
      seder_id: sederId,
      effective_from: effectiveFrom,
      days,
    })
  }

  const cancelPending = async (id: number) => {
    await deleteMutation.mutateAsync(id)
  }

  const resetErrors = () => {
    createMutation.reset()
    updateMutation.reset()
    deleteMutation.reset()
  }

  return {
    view: {
      isLoading: patternsQuery.isLoading,
      isError: patternsQuery.isError,
      ...derived.view,
    },
    pendingRow: derived.pendingRow,
    saveDays,
    cancelPending,
    isSaving: createMutation.isPending || updateMutation.isPending,
    saveError: createMutation.error ?? updateMutation.error,
    isCanceling: deleteMutation.isPending,
    cancelError: deleteMutation.error,
    resetErrors,
  }
}
