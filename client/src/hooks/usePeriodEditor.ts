import { useCallback, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  calendarQueries,
  useCreatePeriodMutation,
  useUpdatePeriodMutation,
  useDeletePeriodMutation,
} from '../react-query/calendar'
import type {
  CalendarPeriod,
  PeriodFormValues,
} from '../types/calendar.type'
import type { ApiError } from '../api/apiError'
import { addDays } from '../utils/calendarHelpers'
import { todayISO } from '../utils/time'

type EditorState =
  | { type: 'closed' }
  | { type: 'editing'; periodId: number }
  | {
      type: 'creating'
      origin: 'append'
      defaultValues: PeriodFormValues
    }
  | {
      type: 'creating'
      origin: 'gap'
      from: string
      to: string
      defaultValues: PeriodFormValues
    }

const CREATE_DEFAULTS: PeriodFormValues = {
  name: '',
  period_type: 'zman',
  start_date: '',
  end_date: '',
  note: '',
}

type PeriodEditorOptions = {
  onCreated?: (period: CalendarPeriod) => void
}

export function usePeriodEditor(options?: PeriodEditorOptions) {
  const onCreated = options?.onCreated
  const [state, setState] = useState<EditorState>({ type: 'closed' })

  const periodsQuery = useQuery(calendarQueries.periods())
  const createMutation = useCreatePeriodMutation()
  const updateMutation = useUpdatePeriodMutation()
  const deleteMutation = useDeletePeriodMutation()

  const editingPeriod =
    state.type === 'editing'
      ? (periodsQuery.data?.find((p) => p.id === state.periodId) ?? null)
      : null

  const close = useCallback(() => {
    setState({ type: 'closed' })
  }, [])

  const openEdit = useCallback(
    (periodId: number) => {
      if (state.type === 'editing' && state.periodId === periodId) {
        close()
        return
      }
      updateMutation.reset()
      deleteMutation.reset()
      setState({ type: 'editing', periodId })
    },
    [state, close, updateMutation, deleteMutation],
  )

  const openCreateAppend = useCallback(() => {
    if (state.type === 'creating' && state.origin === 'append') {
      close()
      return
    }
    const periods = periodsQuery.data ?? []
    let start_date = todayISO()
    if (periods.length > 0) {
      const maxEnd = periods.reduce(
        (max, p) => (p.end_date > max ? p.end_date : max),
        periods[0].end_date,
      )
      start_date = addDays(maxEnd, 1)
    }
    createMutation.reset()
    setState({
      type: 'creating',
      origin: 'append',
      defaultValues: { ...CREATE_DEFAULTS, start_date },
    })
  }, [state, close, periodsQuery.data, createMutation])

  const openCreateFromGap = useCallback(
    (from: string, to: string) => {
      if (
        state.type === 'creating' &&
        state.origin === 'gap' &&
        state.from === from &&
        state.to === to
      ) {
        close()
        return
      }
      createMutation.reset()
      setState({
        type: 'creating',
        origin: 'gap',
        from,
        to,
        defaultValues: { ...CREATE_DEFAULTS, start_date: from, end_date: to },
      })
    },
    [state, close, createMutation],
  )

  const submitCreate = useCallback(
    async (values: PeriodFormValues) => {
      try {
        const created = await createMutation.mutateAsync({
          name: values.name,
          period_type: values.period_type,
          start_date: values.start_date,
          end_date: values.end_date,
          note: values.note.trim() || null,
        })
        onCreated?.(created)
        setState({ type: 'closed' })
      } catch {
        /* השגיאה מוצגת דרך createStatus.error */
      }
    },
    [createMutation, onCreated],
  )

  const submitEdit = useCallback(
    async (values: PeriodFormValues) => {
      if (state.type !== 'editing') return
      try {
        await updateMutation.mutateAsync({
          id: state.periodId,
          payload: {
            name: values.name,
            period_type: values.period_type,
            start_date: values.start_date,
            end_date: values.end_date,
            note: values.note.trim() || null,
          },
        })
        setState({ type: 'closed' })
      } catch {
        /* השגיאה מוצגת דרך updateStatus.error */
      }
    },
    [state, updateMutation],
  )

  const confirmDelete = useCallback(async () => {
    if (state.type !== 'editing') return
    try {
      await deleteMutation.mutateAsync(state.periodId)
      setState({ type: 'closed' })
    } catch {
      /* השגיאה מוצגת דרך deleteStatus.error */
    }
  }, [state, deleteMutation])

  return {
    periodsCount: (periodsQuery.data ?? []).length,
    openPeriodId: state.type === 'editing' ? state.periodId : null,
    isCreatingAppend: state.type === 'creating' && state.origin === 'append',
    gapKey:
      state.type === 'creating' && state.origin === 'gap'
        ? `${state.from}-${state.to}`
        : null,
    editingPeriod,
    isCreating: state.type === 'creating',
    createDefaults: state.type === 'creating' ? state.defaultValues : null,
    openEdit,
    openCreateAppend,
    openCreateFromGap,
    close,
    submitCreate,
    submitEdit,
    confirmDelete,
    createStatus: {
      isPending: createMutation.isPending,
      error: (createMutation.error as ApiError | null) ?? null,
    },
    updateStatus: {
      isPending: updateMutation.isPending,
      error: (updateMutation.error as ApiError | null) ?? null,
    },
    deleteStatus: {
      isPending: deleteMutation.isPending,
      error: (deleteMutation.error as ApiError | null) ?? null,
    },
  }
}

export type PeriodEditor = ReturnType<typeof usePeriodEditor>
