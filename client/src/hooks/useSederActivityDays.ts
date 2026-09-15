import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import type { ApiError } from '../api/apiError'
import {
  calendarQueries,
  useCreatePatternMutation,
  useUpdatePatternDaysMutation,
} from '../react-query/calendar'
import type {
  ActivityDaysChange,
  PatternDays,
  SederActivityDaysView,
} from '../types/calendar.type'
import {
  describeDaysChange,
  hasSederStarted,
  resolvePatternWrite,
  selectLatestPatternRow,
  selectPendingDayKey,
  weekDayKeyOf,
} from '../utils/activityDaysHelpers'
import { FALLBACK_PATTERN_DAYS, toPatternDays } from '../utils/calendarHelpers'
import { currentSecondsInIsrael, todayISO } from '../utils/time'

export function useSederActivityDays(
  sederId: number,
  startTime: string | undefined,
): {
  view: SederActivityDaysView
  describeChange: (chosen: PatternDays) => ActivityDaysChange
  save: (chosen: PatternDays) => Promise<boolean>
  isSaving: boolean
  saveError: ApiError | null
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

  const { currentDays, pendingDayKey, latest } = useMemo(() => {
    const group =
      patternsQuery.data?.find((g) => g.seder_id === sederId) ?? null
    const today = todayISO()
    const latest = group ? selectLatestPatternRow(group.history) : null
    return {
      currentDays: latest ? toPatternDays(latest) : FALLBACK_PATTERN_DAYS,
      pendingDayKey: selectPendingDayKey({
        latest,
        effective: group?.effective ?? null,
        today,
      }),
      latest,
    }
  }, [patternsQuery.data, sederId])

  const describeChange = (chosen: PatternDays): ActivityDaysChange =>
    describeDaysChange({
      current: currentDays,
      chosen,
      todayKey: weekDayKeyOf(todayISO()),
      started: hasSederStarted(startTime, currentSecondsInIsrael()),
    })

  async function save(chosen: PatternDays): Promise<boolean> {
    const decision = resolvePatternWrite({
      latest,
      today: todayISO(),
      deferToTomorrow: describeChange(chosen).nextWeek,
    })
    try {
      if (decision.kind === 'put') {
        await updateMutation.mutateAsync({
          id: decision.id,
          payload: { days: chosen },
        })
      } else {
        await createMutation.mutateAsync({
          seder_id: sederId,
          effective_from: decision.effective_from,
          days: chosen,
        })
      }
      return true
    } catch {
      /* מוצג דרך saveError */
      return false
    }
  }

  function resetErrors() {
    createMutation.reset()
    updateMutation.reset()
  }

  return {
    view: {
      isLoading: patternsQuery.isLoading,
      isError: patternsQuery.isError,
      currentDays,
      pendingDayKey,
    },
    describeChange,
    save,
    isSaving: createMutation.isPending || updateMutation.isPending,
    saveError: createMutation.error ?? updateMutation.error ?? null,
    resetErrors,
  }
}
