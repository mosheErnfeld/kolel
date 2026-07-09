import { useQuery } from '@tanstack/react-query'
import {
  sedarimQueries,
  useCreateSederMutation,
  useUpdateSederMutation,
  useDeleteSederMutation,
} from '../react-query/sedarim'
import { useModalState } from '../hooks/useModalState'
import { Sedarim } from '../components/sedarim/Sedarim'
import { SederFormModal } from '../components/sedarim/SederFormModal'
import { ApiError } from '../api/apiError'
import type { SederSummary, CreateSederPayload } from '../types/seder.type'

type SedarimModal = { type: 'add' } | { type: 'edit'; seder: SederSummary }

export function SedarimPage() {
  const { data, isLoading, isError, error } = useQuery(sedarimQueries.list())
  const createMutation = useCreateSederMutation()
  const updateMutation = useUpdateSederMutation()
  const deleteMutation = useDeleteSederMutation()
  const { modal, open, close } = useModalState<SedarimModal>()

  const handleCreate = async (payload: CreateSederPayload) => {
    await createMutation.mutateAsync(payload)
    close()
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
          isSubmitting={createMutation.isPending}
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
