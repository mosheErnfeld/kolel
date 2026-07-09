import { useCallback, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import type { RowClickedEvent } from 'ag-grid-community'
import {
  bonusTypesQueries,
  useDeleteBonusTypeMutation,
} from '../../react-query/bonusTypes'
import { sedarimQueries } from '../../react-query/sedarim'
import { DataTable } from '../ag-grid-table/DataTable'
import { LoadingPage } from '../LoadingPage'
import { SectionHeader } from '../ui/SectionHeader'
import { FilterPills } from '../ui/FilterPills'
import { ErrorPanel } from '../ui/ErrorPanel'
import { ConfirmDialog } from '../ui/ConfirmDialog'
import { BonusTypeAddModal } from './BonusTypeAddModal'
import { BonusTypeEditModal } from './BonusTypeEditModal'
import { useStickyOffset } from '../../hooks/useStickyOffset'
import { buildBonusTypesColumns } from '../../constants/bonusTypesColumns'
import { ApiError } from '../../api/apiError'
import type { BonusType } from '../../types/bonusType.type'

type BonusTypesFilter = 'active' | 'inactive' | 'all'

type BonusTypesListProps = {
  /** סוגר את ה-EditModal ומחליף את הטאב הפעיל ל-"תזכורות" ב-ManagementPage. */
  onSwitchToRemindersTab: () => void
}

export function BonusTypesList({ onSwitchToRemindersTab }: BonusTypesListProps) {
  const { ref: topRef, offset: stickyTopOffset } = useStickyOffset()
  const [filter, setFilter] = useState<BonusTypesFilter>('active')
  const [addOpen, setAddOpen] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<BonusType | null>(null)

  const bonusTypesQ = useQuery(bonusTypesQueries.list())
  const sedarimQ = useQuery(sedarimQueries.list())
  const deleteMutation = useDeleteBonusTypeMutation()

  const bonusTypes = useMemo(() => bonusTypesQ.data ?? [], [bonusTypesQ.data])
  const sederNameById = useMemo(() => {
    const map = new Map<number, string>()
    for (const s of sedarimQ.data ?? []) map.set(s.id, s.name)
    return map
  }, [sedarimQ.data])

  const activeCount = useMemo(
    () => bonusTypes.filter((b) => b.is_active).length,
    [bonusTypes],
  )
  const inactiveCount = bonusTypes.length - activeCount

  const filtered = useMemo<BonusType[]>(() => {
    if (filter === 'active') return bonusTypes.filter((b) => b.is_active)
    if (filter === 'inactive') return bonusTypes.filter((b) => !b.is_active)
    return bonusTypes
  }, [bonusTypes, filter])

  const columns = useMemo(
    () => buildBonusTypesColumns(sederNameById),
    [sederNameById],
  )

  const filterItems = useMemo<{ key: BonusTypesFilter; label: string; count: number }[]>(
    () => [
      { key: 'active', label: 'פעילים', count: activeCount },
      { key: 'inactive', label: 'מושבתים', count: inactiveCount },
      { key: 'all', label: 'הכל', count: bonusTypes.length },
    ],
    [activeCount, inactiveCount, bonusTypes.length],
  )

  const handleRowClicked = useCallback((event: RowClickedEvent<BonusType>) => {
    if (event.data) setEditingId(event.data.id)
  }, [])

  const handleRequestDelete = useCallback((bt: BonusType) => {
    setDeleteTarget(bt)
  }, [])

  const handleConfirmDelete = useCallback(async () => {
    if (!deleteTarget) return
    try {
      await deleteMutation.mutateAsync(deleteTarget.id)
      setDeleteTarget(null)
      setEditingId(null)
    } catch {
      // error displayed via deleteMutation.error inside ConfirmDialog
    }
  }, [deleteMutation, deleteTarget])

  const handleCloseDelete = useCallback(() => {
    setDeleteTarget(null)
    deleteMutation.reset()
  }, [deleteMutation])

  if (bonusTypesQ.isLoading || sedarimQ.isLoading) {
    return <LoadingPage message="טוען סוגי בונוסים..." />
  }

  if (bonusTypesQ.isError) {
    return (
      <ErrorPanel
        message={`שגיאה בטעינת סוגי בונוסים: ${bonusTypesQ.error?.message ?? 'שגיאה לא ידועה'}`}
      />
    )
  }

  const deleteWillBeSoft = (deleteTarget?.reports_count ?? 0) > 0
  const deleteMessage = !deleteTarget
    ? ''
    : deleteWillBeSoft
      ? `קיימים ${deleteTarget.reports_count} דיווחים לסוג זה. הוא יושבת (is_active=0) ולא יימחק לצמיתות. להמשיך?`
      : `סוג הבונוס "${deleteTarget.name}" יימחק לצמיתות. להמשיך?`

  return (
    <>
      <section className="flex flex-1 flex-col rounded-xl border border-(--color-border) bg-(--color-bg-surface) p-7 shadow-sm">
        <SectionHeader
          sticky
          stickyRef={topRef}
          title="סוגי בונוסים"
          description="ניהול קטלוג סוגי הבונוסים: תדירות, scope, אופציות ושיוך לסדרים."
          action={
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="inline-flex items-center justify-center rounded-lg bg-(--color-primary) px-4 py-2 text-sm font-medium text-white transition hover:bg-(--color-primary-hover)"
            >
              הוסף סוג בונוס
            </button>
          }
        />

        <FilterPills items={filterItems} value={filter} onChange={setFilter} />

        <DataTable<BonusType>
          rowData={filtered}
          columnDefs={columns}
          stickyTopOffset={stickyTopOffset}
          onRowClicked={handleRowClicked}
        />
      </section>

      {addOpen && (
        <BonusTypeAddModal
          isOpen
          onClose={() => setAddOpen(false)}
          existingBonuses={bonusTypes.map((b) => ({ id: b.id, name: b.name }))}
        />
      )}

      {editingId !== null && (
        <BonusTypeEditModal
          isOpen
          bonusTypeId={editingId}
          onClose={() => setEditingId(null)}
          onRequestDelete={handleRequestDelete}
          onSwitchToRemindersTab={() => {
            setEditingId(null)
            onSwitchToRemindersTab()
          }}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          isOpen
          onClose={handleCloseDelete}
          onConfirm={handleConfirmDelete}
          title="מחיקת סוג בונוס"
          message={deleteMessage}
          confirmLabel={deleteWillBeSoft ? 'השבת' : 'מחק'}
          variant="danger"
          isLoading={deleteMutation.isPending}
          error={deleteMutation.error as ApiError | null}
        />
      )}
    </>
  )
}
