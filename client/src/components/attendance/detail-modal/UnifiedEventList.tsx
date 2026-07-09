import type { useDrawerEditor } from '../../../hooks/useDrawerEditor'
import type { SederTimeRange } from '../../../types/attendance.type'
import type { OverlapConflict, UnifiedEvent } from '../../../utils/dayReportSlots'
import {
  STATUS_CONFIG,
  TONE_STYLES,
  type StatusTone,
} from '../../../constants/attendanceStatus'
import { PairRow } from './PairRow'
import { OnesPeriodCard } from './OnesPeriodCard'

type DrawerEditor = ReturnType<typeof useDrawerEditor>

/** רצועת-הצבע (ציר-סוג) - אותו מקור-אמת כמו ה-timeline. */
function eventTone(event: UnifiedEvent): StatusTone {
  if (event.kind === 'attendance') return STATUS_CONFIG.present.tone
  return event.period.ones_type === 'regular'
    ? STATUS_CONFIG.ones_regular.tone
    : STATUS_CONFIG.ones_partial.tone
}

const ONES_FALLBACK_SEDER: SederTimeRange = { start_time: '00:00', end_time: '23:59' }

type UnifiedEventListProps = {
  events: UnifiedEvent[]
  /** מכונת-המצב המאוחדת של ה-drawer (single-editor) - מקור-אמת אחד לשני הסוגים. */
  editor: DrawerEditor
  suggestExit: (entryTime: string) => string
  pairCheckConflict?: (
    entryTime: string,
    exitTime: string,
    excludeEntryId?: number | null,
  ) => OverlapConflict | null
  seder?: SederTimeRange
  onesCheckConflict?: (
    absentFrom: string,
    absentTo: string,
    excludeOnesId?: number | null,
  ) => OverlapConflict | null
}

export function UnifiedEventList({
  events,
  editor,
  suggestExit,
  pairCheckConflict,
  seder,
  onesCheckConflict,
}: UnifiedEventListProps) {
  if (events.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-(--color-border) bg-(--color-bg-app) px-3 py-6 text-center text-sm text-(--color-text-muted)">
        אין כניסות/יציאות או תקופות אונס לסדר זה ביום הנבחר.
      </div>
    )
  }

  const sederRange = seder ?? ONES_FALLBACK_SEDER
  const { active } = editor
  const isAnyActionActive = active.type !== 'none'

  // מספור הזוגות (1..N) נגזר טהורות: כמה זוגות מופיעים לפני האירוע הנוכחי.
  const pairOrdinals = events.map((event, i) =>
    event.kind === 'attendance'
      ? events.slice(0, i).filter((e) => e.kind === 'attendance').length
      : -1,
  )

  return (
    <ul className="flex flex-col gap-2">
      {events.map((event, i) => {
        const tone = eventTone(event)
        const strip = (
          <span
            aria-hidden
            className={`w-1 shrink-0 rounded-full ${TONE_STYLES[tone].dot}`}
          />
        )

        if (event.kind === 'attendance') {
          const { pair } = event
          const isEditing =
            active.type === 'editing' && active.kind === 'attendance' && active.id === pair.entry_id
          const isDeleting =
            active.type === 'deleting' && active.kind === 'attendance' && active.id === pair.entry_id

          return (
            <li
              key={`a-${pair.entry_id ?? pair.exit_id ?? i}`}
              className="flex items-stretch gap-2"
            >
              {strip}
              <div className="min-w-0 flex-1">
                <PairRow
                  pair={pair}
                  index={pairOrdinals[i]}
                  isEditing={isEditing}
                  isDeleting={isDeleting}
                  isAnyActionActive={isAnyActionActive}
                  editStatus={editor.pairStatus.edit}
                  deleteStatus={editor.pairStatus.delete}
                  onStartEdit={() => pair.entry_id != null && editor.start.editPair(pair.entry_id)}
                  onStartDelete={() => pair.entry_id != null && editor.start.deletePair(pair.entry_id)}
                  onCancel={editor.cancel}
                  onSubmitEdit={editor.submitEditPair}
                  onConfirmDelete={editor.confirmDeletePair}
                  suggestExit={suggestExit}
                  checkConflict={pairCheckConflict}
                  seder={seder}
                />
              </div>
            </li>
          )
        }

        const { period } = event
        const isEditing =
          active.type === 'editing' && active.kind === 'ones' && active.id === period.id
        const isDeleting =
          active.type === 'deleting' && active.kind === 'ones' && active.id === period.id
        const isConfirmingApprove =
          active.type === 'confirming-approve' && active.id === period.id
        // slot יחיד - נחשף לכרטיס רק כשהפעולה-המיידית מזוהה עם האונס הזה.
        const immediateStatus =
          editor.immediate.onesId === period.id
            ? { isPending: editor.immediate.isPending, error: editor.immediate.error }
            : { isPending: false, error: null }

        return (
          <li key={`o-${period.id}`} className="flex items-stretch gap-2">
            {strip}
            <div className="min-w-0 flex-1">
              <OnesPeriodCard
                period={period}
                seder={sederRange}
                isEditing={isEditing}
                isDeleting={isDeleting}
                isConfirmingApprove={isConfirmingApprove}
                isAnyActionActive={isAnyActionActive}
                editStatus={editor.onesStatus.update}
                deleteStatus={editor.onesStatus.delete}
                immediateStatus={immediateStatus}
                onStartEdit={() => editor.start.editOnes(period.id)}
                onStartDelete={() => editor.start.deleteOnes(period.id)}
                onStartApprove={() => editor.start.approveOnes(period.id)}
                onCancel={editor.cancel}
                onSubmitEdit={editor.submitEditOnes}
                onConfirmDelete={editor.confirmDeleteOnes}
                onConfirmApprove={editor.confirmApproveOnes}
                onImmediateUpdate={(patch) => editor.immediateUpdateOnes(period.id, patch)}
                checkConflict={onesCheckConflict}
              />
            </div>
          </li>
        )
      })}
    </ul>
  )
}
