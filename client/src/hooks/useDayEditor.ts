import { useCallback, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  calendarQueries,
  useUpdateDayMutation,
  useClearDayMutation,
} from '../react-query/calendar'
import { buildDaySederRoundTrip } from '../utils/calendarHelpers'
import { addDaysISO } from '../utils/time'
import type { DayFormValues } from '../types/calendar.type'
import type { ApiError } from '../api/apiError'

type UseDayEditorOptions = { onDateChange?: (date: string) => void }

export function useDayEditor(options?: UseDayEditorOptions) {
  const onDateChange = options?.onDateChange
  const [selectedDate, setSelectedDate] = useState<string | null>(null)

  const dayQuery = useQuery(
    calendarQueries.days(selectedDate ?? '', selectedDate ?? ''),
  )
  const day = dayQuery.data?.days[0]

  const updateMutation = useUpdateDayMutation()
  const clearMutation = useClearDayMutation()

  const saveDay = useCallback(
    async (values: DayFormValues) => {
      if (!selectedDate) return
      try {
        await updateMutation.mutateAsync({
          date: selectedDate,
          payload: {
            day_type: values.day_type,
            reason: values.reason.trim() || null,
            sedarim: buildDaySederRoundTrip(day),
          },
        })
      } catch {
        /* מוצג דרך saveStatus.error */
      }
    },
    [selectedDate, day, updateMutation],
  )

  const clearDay = useCallback(async () => {
    if (!selectedDate) return
    try {
      await clearMutation.mutateAsync(selectedDate)
    } catch {
      /* מוצג דרך clearStatus.error */
    }
  }, [selectedDate, clearMutation])

  const select = useCallback(
    (date: string) => {
      updateMutation.reset()
      clearMutation.reset()
      setSelectedDate(date)
    },
    [updateMutation, clearMutation],
  )

  const close = useCallback(() => setSelectedDate(null), [])

  // ניווט-חצים: חוצה-חודש -> onDateChange מדפדף את הרשת כדי שהטבעת תישאר גלויה.
  const goPrevDay = useCallback(() => {
    updateMutation.reset()
    clearMutation.reset()
    setSelectedDate((d) => {
      if (!d) return d
      const next = addDaysISO(d, -1)
      onDateChange?.(next)
      return next
    })
  }, [onDateChange, updateMutation, clearMutation])

  const goNextDay = useCallback(() => {
    updateMutation.reset()
    clearMutation.reset()
    setSelectedDate((d) => {
      if (!d) return d
      const next = addDaysISO(d, 1)
      onDateChange?.(next)
      return next
    })
  }, [onDateChange, updateMutation, clearMutation])

  return {
    selectedDate,
    isOpen: selectedDate !== null,
    day,
    dayQuery,
    select,
    close,
    goPrevDay,
    goNextDay,
    saveDay,
    clearDay,
    saveStatus: {
      isPending: updateMutation.isPending,
      error: (updateMutation.error as ApiError | null) ?? null,
    },
    clearStatus: {
      isPending: clearMutation.isPending,
      error: (clearMutation.error as ApiError | null) ?? null,
    },
  }
}

export type DayEditor = ReturnType<typeof useDayEditor>
