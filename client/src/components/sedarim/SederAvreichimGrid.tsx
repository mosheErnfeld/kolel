import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Users, History, Eye, Pencil, Trash2, Undo2 } from 'lucide-react'
import type { ColDef, ICellRendererParams, RowClassParams } from 'ag-grid-community'
import { DataTable } from '../ag-grid-table/DataTable'
import { ActionButton } from '../ag-grid-table/ActionButton'
import { ValidityBadge } from '../common/ValidityBadge'
import { formatDateHe, todayISO } from '../../utils/time'
import {
  getTemporalStatus,
  ASSIGNMENT_VOCAB,
  AVREICH_VOCAB,
} from '../../utils/validity'
import type { SederLinkedAvreich } from '../../types/seder.type'
import { formatFullName } from '../../utils/name'

type SederAvreichimGridProps = {
  avreichim: SederLinkedAvreich[]
  isLoading: boolean
  showHistory: boolean
  onToggleHistory: () => void
  onAssignClick: () => void
  onEditAssignment: (avreich: SederLinkedAvreich) => void
  onUnassign: (avreich: SederLinkedAvreich) => void
  onReactivate: (avreich: SederLinkedAvreich) => void
}

export function SederAvreichimGrid({
  avreichim,
  isLoading,
  showHistory,
  onToggleHistory,
  onAssignClick,
  onEditAssignment,
  onUnassign,
  onReactivate,
}: SederAvreichimGridProps) {
  const navigate = useNavigate()
  const today = todayISO()

  // "משויך כרגע" = שיוך שעדיין לא הסתיים (פעיל/פעיל-עד/עתידי) — inclusive.
  const activeCount = useMemo(
    () =>
      avreichim.filter(
        (a) => getTemporalStatus({ valid_from: a.valid_from, valid_to: a.valid_to }, today) !== 'ended',
      ).length,
    [avreichim, today],
  )

  const ActionsCellRenderer = useMemo(() => {
    return function ActionsCellRendererInner(
      params: ICellRendererParams<SederLinkedAvreich>,
    ) {
      const row = params.data
      if (!row) return null
      const assignmentStatus = getTemporalStatus(
        { valid_from: row.valid_from, valid_to: row.valid_to },
        today,
      )
      const avreichInactive = row.is_active === 0
      return (
        <div className="flex items-center justify-center gap-1">
          <ActionButton
            label="צפייה"
            icon={<Eye size={16} strokeWidth={2} />}
            onClick={() => navigate(`/avreichim/${row.id}`)}
          />
          <ActionButton
            label="עריכת תאריכים"
            icon={<Pencil size={16} strokeWidth={2} />}
            onClick={() => onEditAssignment(row)}
          />
          {assignmentStatus === 'active' && (
            <ActionButton
              label="הסרה מהסדר"
              icon={<Trash2 size={16} strokeWidth={2} />}
              onClick={() => onUnassign(row)}
              variant="danger"
            />
          )}
          {assignmentStatus === 'ended' && (
            <ActionButton
              label="החזרה לסדר"
              title={
                avreichInactive
                  ? 'האברך לא פעיל בכולל — יש להפעיל אותו מחדש מדף האברך'
                  : 'החזרה לסדר'
              }
              icon={<Undo2 size={16} strokeWidth={2} />}
              onClick={() => onReactivate(row)}
              disabled={avreichInactive}
            />
          )}
        </div>
      )
    }
  }, [navigate, onEditAssignment, onUnassign, onReactivate, today])

  const columnDefs = useMemo<ColDef<SederLinkedAvreich>[]>(
    () => [
      {
        headerName: 'שם מלא',
        valueGetter: (p) => formatFullName(p.data),
        flex: 2,
      },
      { headerName: 'קוד אישי', field: 'personal_code', flex: 1 },
      {
        headerName: 'משויך מ-',
        field: 'valid_from',
        flex: 1,
        valueFormatter: (p) => formatDateHe(p.value),
      },
      {
        headerName: 'משויך עד',
        field: 'valid_to',
        flex: 1,
        valueFormatter: (p) => formatDateHe(p.value),
      },
      {
        headerName: 'סטטוס שיוך',
        flex: 1,
        sortable: false,
        filter: false,
        cellRenderer: (p: ICellRendererParams<SederLinkedAvreich>) =>
          p.data ? (
            <ValidityBadge
              interval={{ valid_from: p.data.valid_from, valid_to: p.data.valid_to }}
              today={today}
              vocab={ASSIGNMENT_VOCAB}
            />
          ) : null,
      },
      {
        headerName: 'סטטוס בכולל',
        flex: 1,
        sortable: false,
        filter: false,
        cellRenderer: (p: ICellRendererParams<SederLinkedAvreich>) =>
          p.data ? (
            <ValidityBadge
              interval={{
                valid_from: p.data.effective_period_valid_from,
                valid_to: p.data.effective_period_valid_to,
              }}
              today={today}
              vocab={AVREICH_VOCAB}
            />
          ) : null,
      },
      {
        headerName: 'פעולות',
        width: 140,
        minWidth: 140,
        maxWidth: 140,
        pinned: 'left',
        lockPinned: true,
        suppressMovable: true,
        sortable: false,
        filter: false,
        flex: 0,
        cellRenderer: ActionsCellRenderer,
      },
    ],
    [ActionsCellRenderer, today],
  )

  const getRowClass = (params: RowClassParams<SederLinkedAvreich>) =>
    params.data &&
    getTemporalStatus(
      { valid_from: params.data.valid_from, valid_to: params.data.valid_to },
      today,
    ) === 'ended'
      ? 'row-assignment-closed'
      : undefined

  return (
    <section className="rounded-xl border border-(--color-border) bg-(--color-bg-surface) p-5 shadow-sm">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Users size={16} className="text-(--color-primary)" />
          <h2 className="font-semibold text-(--color-text-primary)">
            אברכים משויכים{activeCount > 0 ? ` (${activeCount})` : ''}
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleHistory}
            aria-pressed={showHistory}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium transition ${
              showHistory
                ? 'border-(--color-primary) bg-(--color-primary-soft) text-(--color-primary)'
                : 'border-(--color-border) bg-(--color-bg-surface) text-(--color-text-secondary) hover:bg-(--color-primary-soft)'
            }`}
          >
            <History size={14} />
            הצג היסטוריה
          </button>
          <button
            type="button"
            onClick={onAssignClick}
            className="inline-flex items-center gap-2 rounded-lg bg-(--color-primary) px-3 py-1.5 text-sm font-medium text-white transition hover:bg-(--color-primary-hover)"
          >
            + שיוך אברך
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="rounded-xl border border-dashed border-(--color-border) bg-(--color-bg-app) p-6 text-center text-sm text-(--color-text-muted)">
          טוען...
        </div>
      ) : avreichim.length === 0 ? (
        <div className="rounded-xl border border-dashed border-(--color-border) bg-(--color-bg-app) p-8 text-center">
          <p className="text-sm text-(--color-text-muted)">אין אברכים משויכים לסדר זה.</p>
        </div>
      ) : (
        <DataTable<SederLinkedAvreich>
          rowData={avreichim}
          columnDefs={columnDefs}
          pagination={false}
          getRowClass={getRowClass}
          getRowId={(params) => String(params.data.assignment_id)}
        />
      )}
    </section>
  )
}
