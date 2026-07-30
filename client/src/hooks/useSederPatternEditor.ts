import { useCallback, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { calendarQueries } from '../react-query/calendar'

type EditorState = { type: 'closed' } | { type: 'open'; sederId: number }

export function useSederPatternEditor() {
  const [state, setState] = useState<EditorState>({ type: 'closed' })

  const patternsQuery = useQuery(
    calendarQueries.patterns({ enabled: state.type === 'open' }),
  )

  const group = useMemo(() => {
    if (state.type !== 'open') return null
    return patternsQuery.data?.find((g) => g.seder_id === state.sederId) ?? null
  }, [state, patternsQuery.data])

  const select = useCallback((sederId: number) => {
    setState((prev) =>
      prev.type === 'open' && prev.sederId === sederId
        ? { type: 'closed' }
        : { type: 'open', sederId },
    )
  }, [])

  const close = useCallback(() => setState({ type: 'closed' }), [])

  return {
    openSederId: state.type === 'open' ? state.sederId : null,
    group,
    isLoading: patternsQuery.isLoading,
    isError: patternsQuery.isError,
    select,
    close,
  }
}

export type SederPatternEditor = ReturnType<typeof useSederPatternEditor>
