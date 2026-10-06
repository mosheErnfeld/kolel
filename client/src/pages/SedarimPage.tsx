import { useMemo } from 'react'
import { flushSync } from 'react-dom'
import { useQuery } from '@tanstack/react-query'
import {
  sedarimQueries,
  useCreateSederMutation,
  useUpdateSederMutation,
  useDeleteSederMutation,
} from '../react-query/sedarim'
import { calendarQueries, useCreatePatternMutation } from '../react-query/calendar'
import { useModalState } from '../hooks/useModalState'
import { Sedarim } from '../components/sedarim/Sedarim'
import { SederFormModal } from '../components/sedarim/SederFormModal'
import { ApiError } from '../api/apiError'
import type { SederSummary, CreateSederPayload } from '../types/seder.type'
import type { PatternDays } from '../types/calendar.type'
import { buildSederDaysMap } from '../utils/activityDaysHelpers'
import { todayISO } from '../utils/time'
import { ACTIVITY_DAYS_COPY } from '../constants/activityDaysCopy'

type SedarimModal = { type: 'add' } | { type: 'edit'; seder: SederSummary }

export function SedarimPage() {
  const { data, isLoading, isError, error } = useQuery(sedarimQueries.list())
  const patternsQuery = useQuery(
    calendarQueries.patterns({ includeInactive: true }),
  )
  const daysBySeder = useMemo(
    () =>
      patternsQuery.data ? buildSederDaysMap(patternsQuery.data) : undefined,
    [patternsQuery.data],
  )
  const createMutation = useCreateSederMutation()
  const createPatternMutation = useCreatePatternMutation()
  const updateMutation = useUpdateSederMutation()
  const deleteMutation = useDeleteSederMutation()
  const { modal, open, close } = useModalState<SedarimModal>()

  const handleCreate = async (seder: CreateSederPayload, days?: PatternDays) => {
    const created = await createMutation.mutateAsync(seder)
    let daysSaved = true
    if (days) {
      try {
        await createPatternMutation.mutateAsync({
          seder_id: created.id,
          effective_from: todayISO(),
          days,
        })
      } catch {
        daysSaved = false
      }
    }
    // close הוא setState מהמשך של await; בלי flush ה-alert חוסם לפני שהמודאל נעלם.
    flushSync(() => close())
    if (!daysSaved) window.alert(ACTIVITY_DAYS_COPY.form.saveDaysFailed)
  }

  const handleEdit = async (payload: CreateSederPayload) => {
    if (modal?.type !== 'edit') return
    await updateMutation.mutateAsync({
      id: modal.seder.id,
      payload: {
        name: payload.name,
        start_time: payload.start_time,
        end_time: payload.end_time,
        description: payload.description,
        is_active: payload.is_active ?? 1,
      },
    })
    close()
  }

  const handleDelete = async (seder: SederSummary) => {
    if (!window.confirm(`האם למחוק את הסדר "${seder.name}"?`)) return
    try {
      await deleteMutation.mutateAsync(seder.id)
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'שגיאה לא צפויה, נסה שוב'
      window.alert(message)
    }
  }

  return (
    <>
      <Sedarim
        data={data}
        isLoading={isLoading}
        isError={isError}
        error={error}
        daysBySeder={daysBySeder}
        onAddClick={() => open({ type: 'add' })}
        onEdit={(seder) => open({ type: 'edit', seder })}
        onDelete={handleDelete}
      />

      {modal?.type === 'add' && (
        <SederFormModal
          title="הוספת סדר"
          isOpen
          onClose={close}
          onSubmit={handleCreate}
          isSubmitting={createMutation.isPending || createPatternMutation.isPending}
          error={createMutation.error}
        />
      )}

      {modal?.type === 'edit' && (
        <SederFormModal
          title="עריכת סדר"
          isOpen
          onClose={close}
          onSubmit={handleEdit}
          isSubmitting={updateMutation.isPending}
          error={updateMutation.error}
          defaultValues={modal.seder}
        />
      )}
    </>
  )
}
