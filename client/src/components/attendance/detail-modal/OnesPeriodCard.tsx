import { Pencil, Trash2 } from 'lucide-react'
import type { OnesPeriod, ReportOnesPayload, SederTimeRange, UpdateOnesPayload } from '../../../types/attendance.type'
import type { ApiError } from '../../../api/apiError'
import type { OverlapConflict } from '../../../utils/dayReportSlots'
import { InlineConfirmDelete } from '../../ui/InlineConfirmDelete'
import { OnesPeriodForm } from './OnesPeriodForm'
import { NoteDisplay } from './NoteDisplay'
import { formatDuration, formatDurationShort, formatHM, formatHMS, timeToSeconds } from '../../../utils/time'
import { ONES_TYPE_CONFIG } from '../../../constants/onesType'
import { ONES_STATUS_CONFIG } from '../../../constants/onesStatus'

type ActionStatus = { isPending: boolean; error: ApiError | null }

type OnesSubmitData =
  | Pick<ReportOnesPayload, 'ones_type' | 'absent_from' | 'absent_to' | 'reason'>
  | UpdateOnesPayload

type OnesPeriodCardProps = {
  period: OnesPeriod
  seder: SederTimeRange
  /** מצב-העריכה מגיע מבחוץ (single-editor invariant) - controlled, בדומה ל-PairRow. */
  isEditing: boolean
  isDeleting: boolean
  /** שער-הטופס-הרך פתוח לכרטיס זה (אישור "אושר => טופס" ללא טופס-שנמסר). */
  isConfirmingApprove: boolean
  /** עורך כלשהו פתוח ב-drawer - חוסם פעולות בשורה זו. */
  isAnyActionActive: boolean
  editStatus: ActionStatus
  deleteStatus: ActionStatus
  /** מצב הפעולה-המיידית ל-slot של כרטיס זה בלבד (מסונן לפי onesId ב-ההורה). */
  immediateStatus: ActionStatus
  onStartEdit: () => void
  onStartDelete: () => void
  /** פתיחת שער-הטופס-הרך (כש-"אשר" נלחץ ללא טופס-שנמסר). */
  onStartApprove: () => void
  onCancel: () => void
  onSubmitEdit: (data: OnesSubmitData) => Promise<void>
  onConfirmDelete: () => void
  /** אישור מתוך שער-הטופס: מסמן טופס-נמסר + אושר בפעולה אחת. */
  onConfirmApprove: () => void
  /** עדכון מיידי (אשר/דחה/checkbox) שאינו פותח עורך; מחזיר האם הצליח. */
  onImmediateUpdate: (patch: UpdateOnesPayload) => Promise<boolean>
  /** שיקוף חפיפה בזמן-אמת (בונה ההורה מהליבה). מועבר לטופס-העריכה. */
  checkConflict?: (
    absentFrom: string,
    absentTo: string,
    excludeOnesId?: number | null,
  ) => OverlapConflict | null
}

export function OnesPeriodCard({
  period,
  seder,
  isEditing,
  isDeleting,
  isConfirmingApprove,
  isAnyActionActive,
  editStatus,
  deleteStatus,
  immediateStatus,
  onStartEdit,
  onStartDelete,
  onStartApprove,
  onCancel,
  onSubmitEdit,
  onConfirmDelete,
  onConfirmApprove,
  onImmediateUpdate,
  checkConflict,
}: OnesPeriodCardProps) {
  const busy = editStatus.isPending || deleteStatus.isPending || immediateStatus.isPending
  const canAct = !isAnyActionActive && !busy

  const typeConf = ONES_TYPE_CONFIG[period.ones_type]
  const statusConf = ONES_STATUS_CONFIG[period.status]

  const durationSeconds = Math.max(0, timeToSeconds(period.absent_to) - timeToSeconds(period.absent_from))
  const timeTooltip = `מ-${formatHMS(period.absent_from)} · עד ${formatHMS(period.absent_to)}`

  if (isEditing) {
    return (
      <div className="rounded-lg border border-(--color-border) bg-(--color-bg-surface) px-3 py-2.5">
        <OnesPeriodForm
          defaultValues={{
            absent_from: period.absent_from,
            absent_to: period.absent_to,
            reason: period.reason ?? '',
          }}
          seder={seder}
          onSubmit={onSubmitEdit}
          onCancel={onCancel}
          isSubmitting={editStatus.isPending}
          error={editStatus.error}
          submitLabel="שמור"
          checkConflict={checkConflict}
          excludeOnesId={period.id}
        />
      </div>
    )
  }

  return (
    <div className="rounded-lg border border-(--color-border) bg-(--color-bg-surface) px-3 py-2.5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span
            className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-semibold ${typeConf.classes}`}
            title={typeConf.fullLabel}
          >
            {typeConf.label}
          </span>
          <div className="flex min-w-0 flex-col gap-0.5 text-sm">
            <div className="flex flex-wrap items-center gap-2 text-(--color-text-primary)" title={timeTooltip}>
              <span className="font-medium">{formatHM(period.absent_from)}</span>
              <span className="text-(--color-text-muted)">←</span>
              <span className="font-medium">{formatHM(period.absent_to)}</span>
              <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusConf.classes}`}>
                {statusConf.label}
              </span>
            </div>
            <span
              className="text-xs text-(--color-text-muted)"
              title={formatDuration(durationSeconds)}
            >
              {formatDurationShort(durationSeconds)}
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {isDeleting ? (
            <InlineConfirmDelete
              isPending={deleteStatus.isPending}
              onConfirm={onConfirmDelete}
              onCancel={onCancel}
            />
          ) : isConfirmingApprove ? null : (
            <>
              {period.status === 'pending' && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      period.form_submitted ? onImmediateUpdate({ status: 'approved' }) : onStartApprove()
                    }
                    disabled={!canAct}
                    title="אשר"
                    className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-50"
                  >
                    אשר
                  </button>
                  <button
                    type="button"
                    onClick={() => onImmediateUpdate({ status: 'rejected' })}
                    disabled={!canAct}
                    title="דחה"
                    className="rounded-lg bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 transition hover:bg-red-100 disabled:opacity-50"
                  >
                    דחה
                  </button>
                  <span className="mx-0.5 h-5 w-px bg-(--color-border)" aria-hidden />
                </div>
              )}
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={onStartEdit}
                  disabled={!canAct}
                  title="ערוך אונס"
                  aria-label="ערוך אונס"
                  className="grid h-8 w-8 place-items-center rounded text-(--color-text-muted) transition hover:bg-(--color-primary-soft) hover:text-(--color-primary) disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Pencil size={14} strokeWidth={2} />
                </button>
                <button
                  type="button"
                  onClick={onStartDelete}
                  disabled={!canAct}
                  title="מחק אונס"
                  aria-label="מחק אונס"
                  className="grid h-8 w-8 place-items-center rounded text-(--color-text-muted) transition hover:bg-(--color-danger-bg) hover:text-(--color-danger-text) disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Trash2 size={14} strokeWidth={2} />
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {isConfirmingApprove && (
        <div className="mt-2 rounded-lg border border-(--color-border) bg-(--color-bg-app) px-2.5 py-2">
          <InlineConfirmDelete
            tone="approve"
            question="אין טופס שנמסר. לסמן כנמסר ולאשר?"
            confirmLabel="אשר"
            isPending={immediateStatus.isPending}
            onConfirm={onConfirmApprove}
            onCancel={onCancel}
          />
        </div>
      )}

      {period.reason && <NoteDisplay label="סיבה" text={period.reason} />}

      <div className="mt-2 flex items-center gap-2">
        <input
          type="checkbox"
          id={`form-submitted-${period.id}`}
          checked={period.form_submitted}
          disabled={!canAct}
          onChange={(e) => onImmediateUpdate({ form_submitted: e.target.checked })}
          className="h-4 w-4 cursor-pointer accent-(--color-primary) disabled:cursor-not-allowed"
        />
        <label
          htmlFor={`form-submitted-${period.id}`}
          className="cursor-pointer select-none text-xs text-(--color-text-secondary)"
        >
          טופס נמסר
        </label>
      </div>

      {isDeleting && deleteStatus.error && (
        <div className="mt-2 rounded-md bg-(--color-danger-bg) px-2.5 py-1.5 text-xs text-(--color-danger-text)">
          {deleteStatus.error.message}
        </div>
      )}

      {immediateStatus.error && (
        <div className="mt-2 rounded-md bg-(--color-danger-bg) px-2.5 py-1.5 text-xs text-(--color-danger-text)">
          {immediateStatus.error.message}
        </div>
      )}
    </div>
  )
}
