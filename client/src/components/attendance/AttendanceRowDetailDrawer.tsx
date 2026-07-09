import { Clock, Plus } from 'lucide-react'
import { Drawer } from '../ui/Drawer'
import { useDrawerEditor } from '../../hooks/useDrawerEditor'
import type {
  AttendanceRow,
  SederInfo,
  SederTimeRange,
} from '../../types/attendance.type'
import { formatHM, formatHMS, secondsToHMS, timeToSeconds } from '../../utils/time'
import {
  buildUnifiedEvents,
  computeSuggestedExit,
  getReportingState,
  normalizeCandidate,
  suggestedEntryDefault,
  suggestedOnesDefault,
  validateOnesCandidate,
  validatePairCandidate,
  type OverlapConflict,
  type SederBounds,
} from '../../utils/dayReportSlots'
import { formatFullName } from '../../utils/name'
import { DayTimeline } from './day-timeline/DayTimeline'
import { AttendanceStatusBadge } from './detail-modal/AttendanceStatusBadge'
import { AttendanceSummary } from './detail-modal/AttendanceSummary'
import { PairForm } from './detail-modal/PairForm'
import { OnesPeriodForm } from './detail-modal/OnesPeriodForm'
import { UnifiedEventList } from './detail-modal/UnifiedEventList'

type AttendanceRowDetailDrawerProps = {
  isOpen: boolean
  onClose: () => void
  row: AttendanceRow | null
  date: string
  sederId: number
  seder?: SederInfo
  initialMode?: 'view' | 'add'
  /** רענון רשימת-הנוכחות בתהליך - חוסם הוספה כדי שה-mirror לא יחושב מול נתון מיושן. */
  isRefetching?: boolean
}

export function AttendanceRowDetailDrawer({
  isOpen,
  onClose,
  row,
  date,
  sederId,
  seder,
  initialMode,
  isRefetching,
}: AttendanceRowDetailDrawerProps) {
  const bounds: SederBounds = seder
    ? { startSec: timeToSeconds(seder.start_time), endSec: timeToSeconds(seder.end_time) }
    : { startSec: 0, endSec: 24 * 3600 - 1 }

  // מקור-אמת אחד לנרמול-הנגיעה (בנוי על normalizeCandidate). מוזרק ל-hook (submit)
  // וגם משמש את שיקוף-החפיפה (mirror) - כדי שנגיעה תיפול/תיבדק בדיוק אותו דבר.
  // מגן על row===null כי מוגדר לפני שער-היציאה (hooks לפני return מותנה).
  const normalizePairTimes = (
    entryTime: string,
    exitTime: string,
    excludeEntryId?: number | null,
  ): { entry_time: string; exit_time: string } => {
    if (!row || !entryTime) return { entry_time: entryTime, exit_time: exitTime }
    const hasExit = !!exitTime
    const norm = normalizeCandidate(
      row,
      bounds,
      timeToSeconds(entryTime),
      hasExit ? timeToSeconds(exitTime) : bounds.endSec,
      { kind: 'attendance', id: excludeEntryId ?? null },
    )
    return {
      entry_time: secondsToHMS(norm.startSec),
      exit_time: hasExit ? secondsToHMS(norm.endSec) : '',
    }
  }

  const normalizeOnesTimes = (
    absentFrom: string,
    absentTo: string,
    excludeOnesId?: number | null,
  ): { absent_from: string; absent_to: string } => {
    if (!row || !absentFrom || !absentTo)
      return { absent_from: absentFrom, absent_to: absentTo }
    const norm = normalizeCandidate(
      row,
      bounds,
      timeToSeconds(absentFrom),
      timeToSeconds(absentTo),
      { kind: 'ones', id: excludeOnesId ?? null },
    )
    return {
      absent_from: secondsToHMS(norm.startSec),
      absent_to: secondsToHMS(norm.endSec),
    }
  }

  const editor = useDrawerEditor({
    avreichId: row?.avreich_id ?? 0,
    sederId,
    date,
    isOpen,
    initialMode,
    normalizePairTimes,
    normalizeOnesTimes,
  })

  if (!row) return null

  const { active } = editor
  const isAnyActionActive = active.type !== 'none'

  const suggestExitFrom = (time: string): string =>
    time ? secondsToHMS(computeSuggestedExit(row, bounds, timeToSeconds(time))) : ''

  // mirror: מנרמל קודם (אותו helper) ורק אז מאמת - נגיעה תקינה נדחפת ולא מציגה
  // באנר, בעוד חפיפה-עמוקה (ש-normalizeCandidate מחזיר כמות-שהיא) עדיין נחסמת.
  const checkPairConflict = (
    entryTime: string,
    exitTime: string,
    excludeEntryId?: number | null,
  ): OverlapConflict | null => {
    if (!entryTime) return null
    const n = normalizePairTimes(entryTime, exitTime, excludeEntryId)
    return validatePairCandidate(
      row,
      bounds,
      timeToSeconds(n.entry_time),
      n.exit_time ? timeToSeconds(n.exit_time) : null,
      excludeEntryId ?? null,
    )
  }

  const checkOnesConflict = (
    absentFrom: string,
    absentTo: string,
    excludeOnesId?: number | null,
  ): OverlapConflict | null => {
    if (!absentFrom || !absentTo) return null
    const n = normalizeOnesTimes(absentFrom, absentTo, excludeOnesId)
    return validateOnesCandidate(
      row,
      bounds,
      timeToSeconds(n.absent_from),
      timeToSeconds(n.absent_to),
      excludeOnesId ?? null,
    )
  }

  const entryDefault = suggestedEntryDefault(row, bounds)
  const addDefaultValues = {
    entry_time: entryDefault
      ? secondsToHMS(entryDefault.entrySec)
      : seder?.start_time
        ? formatHMS(seder.start_time)
        : '',
    exit_time: entryDefault
      ? secondsToHMS(entryDefault.exitSec)
      : seder?.end_time
        ? formatHMS(seder.end_time)
        : '',
    note: '',
  }

  const onesDef = suggestedOnesDefault(row, bounds)
  const onesDefault = onesDef
    ? { absent_from: secondsToHMS(onesDef.fromSec), absent_to: secondsToHMS(onesDef.toSec) }
    : undefined

  const reporting = getReportingState(row, bounds)

  const unifiedEvents = buildUnifiedEvents(row)
  const onesSeder: SederTimeRange = seder ?? { start_time: '00:00', end_time: '23:59' }

  const isAddingPair = active.type === 'adding' && active.kind === 'attendance'
  const isAddingOnes = active.type === 'adding' && active.kind === 'ones'

  const handleClose = () => {
    editor.reset()
    onClose()
  }

  return (
    <Drawer
      isOpen={isOpen}
      onClose={handleClose}
      title={`פירוט נוכחות - ${formatFullName(row)}`}
      width={600}
    >
      <div className="flex flex-col gap-5">
        {/* Header */}
        <div className="flex flex-wrap items-center gap-3 text-sm text-(--color-text-secondary)">
          <span>{date}</span>
          {seder && (
            <>
              <span className="text-(--color-text-muted)">·</span>
              <span className="font-medium text-(--color-text-primary)">{seder.name}</span>
              <span className="flex items-center gap-1 text-xs text-(--color-text-muted)">
                <Clock className="h-3.5 w-3.5" />
                {formatHM(seder.start_time)}-{formatHM(seder.end_time)}
              </span>
            </>
          )}
          <span className="ms-auto">
            <AttendanceStatusBadge status={row.status} />
          </span>
        </div>

        <DayTimeline row={row} date={date} seder={seder} />

        <AttendanceSummary row={row} />

        {row.note && (
          <div className="rounded-lg border border-(--color-border) bg-(--color-bg-app) px-3 py-2.5">
            <div className="text-xs text-(--color-text-muted)">הערה</div>
            <div className="mt-1 text-sm whitespace-pre-wrap text-(--color-text-primary)">{row.note}</div>
          </div>
        )}

        <UnifiedEventList
          events={unifiedEvents}
          editor={editor}
          suggestExit={suggestExitFrom}
          pairCheckConflict={checkPairConflict}
          seder={seder}
          onesCheckConflict={checkOnesConflict}
        />

        {/* פוטר-כפתורים משותף - שני כפתורי-הוספה, כל אחד עם החסימה/הטולטיפ שלו,
            כפופים ל-single-editor (מושבתים כשעורך כלשהו פתוח). */}
        <div className="flex flex-col gap-2 border-t border-(--color-border) pt-4">
          {isAddingPair ? (
            <div className="rounded-lg border border-(--color-border) bg-(--color-bg-surface) px-3 py-2.5">
              <PairForm
                defaultValues={addDefaultValues}
                showNote={row.session_id == null}
                isSubmitting={editor.pairStatus.add.isPending}
                error={editor.pairStatus.add.error}
                onCancel={editor.cancel}
                onSubmit={editor.submitAddPair}
                submitLabel="הוסף"
                suggestedFields={['entry_time', 'exit_time']}
                suggestExit={suggestExitFrom}
                checkConflict={checkPairConflict}
                seder={seder}
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={editor.start.addPair}
              disabled={!reporting.canReportEntry || isAnyActionActive || !!isRefetching}
              title={isRefetching ? 'מסנכרן נתונים...' : (reporting.entryBlockReason ?? 'הוסף כניסה')}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-(--color-border) px-3 py-2 text-sm text-(--color-text-muted) transition hover:border-(--color-primary) hover:text-(--color-primary) disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Plus size={14} strokeWidth={2} />
              הוסף כניסה
            </button>
          )}

          {isAddingOnes ? (
            <div className="rounded-lg border border-(--color-border) bg-(--color-bg-surface) px-3 py-2.5">
              <p className="mb-3 text-sm font-medium text-(--color-text-primary)">הוסף תקופת אונס</p>
              <OnesPeriodForm
                seder={onesSeder}
                defaultValues={onesDefault}
                suggestedFields={onesDefault ? ['absent_from', 'absent_to'] : undefined}
                onSubmit={editor.submitAddOnes}
                onCancel={editor.cancel}
                isSubmitting={editor.onesStatus.create.isPending}
                error={editor.onesStatus.create.error}
                submitLabel="הוסף"
                checkConflict={checkOnesConflict}
                suggestAbsentTo={suggestExitFrom}
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={editor.start.addOnes}
              disabled={!reporting.canReportOnes || isAnyActionActive || !!isRefetching}
              title={isRefetching ? 'מסנכרן נתונים...' : (reporting.onesBlockReason ?? 'הוסף תקופת אונס')}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-(--color-border) px-3 py-2 text-sm text-(--color-text-muted) transition hover:border-(--color-primary) hover:text-(--color-primary) disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Plus size={14} strokeWidth={2} />
              הוסף תקופת אונס
            </button>
          )}
        </div>
      </div>
    </Drawer>
  )
}
