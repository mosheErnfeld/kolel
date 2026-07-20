import { LogOut, Pencil, Trash2 } from 'lucide-react'
import { InlineConfirmDelete } from '../../ui/InlineConfirmDelete'
import { PairForm } from './PairForm'
import { NoteDisplay } from './NoteDisplay'
import type { AttendanceEventPair, PairFormValues, SederTimeRange } from '../../../types/attendance.type'
import type { ApiError } from '../../../api/apiError'
import { formatDuration, formatDurationShort, formatHM, formatHMS } from '../../../utils/time'
import type { OverlapConflict } from '../../../utils/dayReportSlots'
import { TONE_STYLES } from '../../../constants/attendanceStatus'

type PairRowProps = {
  pair: AttendanceEventPair
  index: number
  isEditing: boolean
  isDeleting: boolean
  isAnyActionActive: boolean
  editStatus: { isPending: boolean; error: ApiError | null }
  deleteStatus: { isPending: boolean; error: ApiError | null }
  onStartEdit: () => void
  onStartDelete: () => void
  onCancel: () => void
  onSubmitEdit: (values: PairFormValues) => void
  onConfirmDelete: () => void
  /** מחזיר שעת-יציאה מוצעת לפי שעת-כניסה; משמש לסגירת כניסה פתוחה. */
  suggestExit?: (entryTime: string) => string
  /** שיקוף חפיפה בזמן-אמת (אטום - בונה ההורה מהליבה). */
  checkConflict?: (
    entryTime: string,
    exitTime: string,
    excludeEntryId?: number | null,
  ) => OverlapConflict | null
  /** גבולות הסדר לוולידציית-טווח בטופס. */
  seder?: SederTimeRange
}

export function PairRow({
  pair,
  index,
  isEditing,
  isDeleting,
  isAnyActionActive,
  editStatus,
  deleteStatus,
  onStartEdit,
  onStartDelete,
  onCancel,
  onSubmitEdit,
  onConfirmDelete,
  suggestExit,
  checkConflict,
  seder,
}: PairRowProps) {
  const isOpen = pair.exit_time == null
  const isAutoExit = !isOpen && pair.exit_source === 'auto'
  const canAct = !isAnyActionActive
  const editLabel = isOpen ? 'הוסף יציאה' : isAutoExit ? 'תקן יציאה' : 'ערוך זוג'

  const entryHMS = formatHMS(pair.entry_time ?? '')
  const editDefaultValues: PairFormValues = {
    entry_time: entryHMS,
    exit_time: isOpen
      ? suggestExit?.(entryHMS) ?? ''
      : formatHMS(pair.exit_time ?? ''),
    entry_note: pair.entry_note ?? '',
  }

  // tooltip מאוחד לשעות (כניסה+יציאה) עם הזמן המדויק עד השנייה.
  const timeTooltip = pair.entry_time
    ? `כניסה ${formatHMS(pair.entry_time)} · ${
        pair.exit_time ? `יציאה ${formatHMS(pair.exit_time)}` : 'עדיין בפנים'
      }`
    : undefined

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-(--color-border) bg-(--color-bg-surface) px-3 py-2.5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-(--color-primary-soft) text-xs font-semibold text-(--color-primary)">
            {index + 1}
          </span>
          <div className="flex flex-col gap-0.5 text-sm">
            <div className="flex items-center gap-2 text-(--color-text-primary)" title={timeTooltip}>
              <span className="font-medium">
                {pair.entry_time ? formatHM(pair.entry_time) : 'ללא'}
              </span>
              <span className="text-(--color-text-muted)">←</span>
              {isOpen ? (
                <span className="font-medium text-amber-600">עדיין בפנים</span>
              ) : (
                <span className="font-medium">{formatHM(pair.exit_time!)}</span>
              )}
              {isAutoExit && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${TONE_STYLES.amber.badge}`}
                  title="היציאה נרשמה אוטומטית - מומלץ לתקן"
                >
                  יציאה אוטומטית
                </span>
              )}
            </div>
            {!isOpen && pair.duration_seconds != null && (
              <span
                className="text-xs text-(--color-text-muted)"
                title={formatDuration(pair.duration_seconds)}
              >
                {formatDurationShort(pair.duration_seconds)}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1">
          {isDeleting ? (
            <InlineConfirmDelete
              isPending={deleteStatus.isPending}
              onConfirm={onConfirmDelete}
              onCancel={onCancel}
            />
          ) : (
            <>
              {!isEditing && pair.entry_id != null && (
                <>
                  <button
                    type="button"
                    onClick={onStartEdit}
                    disabled={!canAct}
                    title={editLabel}
                    aria-label={editLabel}
                    className="grid h-8 w-8 place-items-center rounded text-(--color-text-muted) transition hover:bg-(--color-primary-soft) hover:text-(--color-primary) disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {isOpen ? <LogOut size={14} strokeWidth={2} /> : <Pencil size={14} strokeWidth={2} />}
                  </button>
                  <button
                    type="button"
                    onClick={onStartDelete}
                    disabled={!canAct}
                    title="מחק זוג"
                    aria-label="מחק זוג"
                    className="grid h-8 w-8 place-items-center rounded text-(--color-text-muted) transition hover:bg-(--color-danger-bg) hover:text-(--color-danger-text) disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Trash2 size={14} strokeWidth={2} />
                  </button>
                </>
              )}
            </>
          )}
        </div>
      </div>

      {!isEditing && pair.entry_note && <NoteDisplay label="הערה" text={pair.entry_note} />}

      {isEditing && (
        <PairForm
          defaultValues={editDefaultValues}
          isSubmitting={editStatus.isPending}
          error={editStatus.error}
          onCancel={onCancel}
          onSubmit={onSubmitEdit}
          submitLabel="שמור"
          suggestedFields={isOpen ? ['exit_time'] : undefined}
          suggestExit={isOpen ? suggestExit : undefined}
          checkConflict={checkConflict}
          excludeEntryId={pair.entry_id}
          seder={seder}
        />
      )}
    </div>
  )
}
