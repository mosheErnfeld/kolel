import { useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Drawer } from '../ui/Drawer'
import { Switch } from '../ui/Switch'
import { ConfirmDialog } from '../ui/ConfirmDialog'
import { ErrorPanel } from '../ui/ErrorPanel'
import { todayISO } from '../../utils/time'
import {
  addScheduleActionLabel,
  dayOfWeekLabel,
  deleteLastScheduleEntryMessage,
  deleteNoEffectiveAfterMessage,
  deleteScheduleEntryConfirmMessage,
  EFFECTIVE_ROW_BADGE,
  formatEffectiveFromLabel,
  FUTURE_ROW_BADGE,
  isFutureScheduleEntry,
  periodTargetLabelByFrequency,
  streamDisabledNotice,
  streamEnabledLabel,
  TEXT_SEP,
} from '../../utils/reminderLabels'
import { ScheduleEntryForm } from './ScheduleEntryForm'
import {
  remindersQueries,
  useUpdateStreamMutation,
  useDeleteScheduleEntryMutation,
} from '../../react-query/reminders'
import type { BonusFrequency } from '../../types/bonus.type'
import type { ReminderScheduleEntry } from '../../types/reminder.type'

type ScheduleDrawerProps = {
  streamId: number
  isOpen: boolean
  onClose: () => void
}

function reminderDayChip(
  reminderDay: number,
  frequency: BonusFrequency | null | undefined,
): string {
  return frequency === 'weekly'
    ? dayOfWeekLabel(reminderDay)
    : `יום ${reminderDay}`
}

export function ScheduleDrawer({ streamId, isOpen, onClose }: ScheduleDrawerProps) {
  const [editingEntry, setEditingEntry] = useState<ReminderScheduleEntry | 'new' | null>(null)
  const [deleteTargetId, setDeleteTargetId] = useState<number | null>(null)

  const scheduleQ = useQuery({
    ...remindersQueries.schedule(streamId),
    enabled: isOpen,
  })

  const listQ = useQuery(remindersQueries.list())

  const updateStreamMutation = useUpdateStreamMutation()
  const deleteScheduleMutation = useDeleteScheduleEntryMutation()

  const stream = useMemo(
    () => listQ.data?.find((s) => s.id === streamId) ?? null,
    [listQ.data, streamId],
  )

  const streamTitle = stream?.bonus?.name ?? 'אונס'
  const frequency = stream?.bonus?.frequency ?? null
  const schedule = useMemo(
    () => scheduleQ.data?.schedule ?? [],
    [scheduleQ.data?.schedule],
  )

  const deleteTarget = useMemo(
    () =>
      deleteTargetId !== null
        ? schedule.find((entry) => entry.id === deleteTargetId) ?? null
        : null,
    [deleteTargetId, schedule],
  )

  const deleteMessage = useMemo(() => {
    if (!deleteTarget) return ''
    if (schedule.length === 1) {
      return deleteLastScheduleEntryMessage()
    }
    if (deleteTarget.is_effective) {
      const todayKey = todayISO()
      const remaining = schedule.filter((entry) => entry.id !== deleteTarget.id)
      const previous = remaining
        .filter((entry) => entry.effective_from <= todayKey)
        .sort((a, b) => b.effective_from.localeCompare(a.effective_from))[0]
      if (previous) {
        const label = formatEffectiveFromLabel(previous.effective_from, frequency)
        const dayChip = reminderDayChip(previous.reminder_day, frequency)
        return `ההגדרה הקודמת תחול במקומה: ${dayChip} (${label}).`
      }
      return deleteNoEffectiveAfterMessage(frequency)
    }
    return deleteScheduleEntryConfirmMessage()
  }, [deleteTarget, schedule, frequency])

  useEffect(() => {
    if (!isOpen) {
      setEditingEntry(null)
      setDeleteTargetId(null)
      updateStreamMutation.reset()
      deleteScheduleMutation.reset()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen])

  const handleToggleEnabled = (next: boolean) => {
    updateStreamMutation.mutate({ id: streamId, payload: { enabled: next } })
  }

  const handleConfirmDelete = () => {
    if (deleteTargetId === null) return
    deleteScheduleMutation.mutate(
      { streamId, scheduleId: deleteTargetId },
      { onSuccess: () => setDeleteTargetId(null) },
    )
  }

  const handleCloseDeleteDialog = () => {
    if (deleteScheduleMutation.isPending) return
    setDeleteTargetId(null)
    deleteScheduleMutation.reset()
  }

  return (
    <>
      <Drawer isOpen={isOpen} title={`ערוך לוח${TEXT_SEP}${streamTitle}`} onClose={onClose}>
        <div className="flex flex-col gap-5">
          {editingEntry === null && stream && (
            <section className="flex flex-col gap-3 rounded-lg border border-(--color-border) bg-(--color-bg-app) p-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-(--color-text-secondary)">
                  {streamEnabledLabel(stream.enabled)}
                </span>
                <Switch
                  checked={stream.enabled}
                  onChange={handleToggleEnabled}
                  disabled={updateStreamMutation.isPending}
                  aria-label={streamEnabledLabel(stream.enabled)}
                />
              </div>
              {!stream.enabled && (
                <p className="text-xs text-(--color-text-muted)">{streamDisabledNotice()}</p>
              )}
              {updateStreamMutation.error && (
                <button
                  type="button"
                  onClick={() => updateStreamMutation.reset()}
                  className="w-full rounded-md bg-(--color-danger-bg) px-2.5 py-1.5 text-right text-xs text-(--color-danger-text) transition hover:opacity-80"
                >
                  שגיאה בעדכון הזרם: {updateStreamMutation.error.message}
                </button>
              )}
            </section>
          )}

          {editingEntry !== null ? (
            <ScheduleEntryForm
              mode={editingEntry === 'new' ? 'create' : 'edit'}
              streamId={streamId}
              frequency={frequency}
              initial={editingEntry === 'new' ? undefined : editingEntry}
              existingEffectiveFroms={schedule.map((entry) => entry.effective_from)}
              onSuccess={() => setEditingEntry(null)}
              onCancel={() => setEditingEntry(null)}
            />
          ) : (
            <section className="flex flex-col gap-3">
              <button
                type="button"
                onClick={() => setEditingEntry('new')}
                className="inline-flex w-full items-center justify-center rounded-lg bg-(--color-primary) px-4 py-2 text-sm font-medium text-white transition hover:bg-(--color-primary-hover)"
              >
                {addScheduleActionLabel(frequency)}
              </button>

              {scheduleQ.isLoading ? (
                <div className="py-6 text-center text-sm text-(--color-text-muted)">טוען...</div>
              ) : scheduleQ.isError ? (
                <ErrorPanel
                  variant="compact"
                  message={`שגיאה בטעינת לוח: ${scheduleQ.error?.message ?? 'שגיאה לא ידועה'}`}
                />
              ) : schedule.length === 0 ? (
                <p className="rounded-lg border border-dashed border-(--color-border) bg-(--color-bg-app) px-4 py-6 text-center text-sm text-(--color-text-muted)">
                  אין הגדרות. הוסף את הראשונה.
                </p>
              ) : (
                <>
                  <h4 className="text-xs font-semibold text-(--color-text-muted)">
                    היסטוריית הלוח
                  </h4>
                  <ul className="flex flex-col gap-2">
                    {schedule.map((entry) => {
                      const effectiveLabel = formatEffectiveFromLabel(
                        entry.effective_from,
                        frequency,
                      )
                      const dayChip = reminderDayChip(entry.reminder_day, frequency)
                      const periodChip = periodTargetLabelByFrequency(
                        entry.period_target,
                        frequency,
                      )
                      const isFuture = isFutureScheduleEntry(entry.effective_from)
                      const rowDisabled = deleteScheduleMutation.isPending
                      return (
                        <li
                          key={entry.id}
                          className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 ${
                            entry.is_effective
                              ? 'border-(--color-primary) bg-(--color-primary-soft)'
                              : 'border-(--color-border) bg-(--color-bg-surface)'
                          }`}
                        >
                          <div className="flex min-w-0 flex-col gap-0.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-medium text-(--color-text-primary)">
                                {effectiveLabel}
                                {TEXT_SEP}
                                {dayChip}
                              </span>
                              <span className="rounded-full border border-(--color-border) bg-(--color-bg-app) px-2 py-0.5 text-xs text-(--color-text-secondary)">
                                {periodChip}
                              </span>
                              {entry.is_effective && (
                                <span className="rounded-full bg-(--color-primary) px-2 py-0.5 text-xs font-medium text-white">
                                  {EFFECTIVE_ROW_BADGE}
                                </span>
                              )}
                              {!entry.is_effective && isFuture && (
                                <span className="rounded-full bg-(--color-warning-bg) px-2 py-0.5 text-xs font-medium text-(--color-warning-text)">
                                  {FUTURE_ROW_BADGE}
                                </span>
                              )}
                            </div>
                            {entry.note && (
                              <span className="truncate text-xs text-(--color-text-muted)">
                                {entry.note}
                              </span>
                            )}
                          </div>
                          <div className="flex shrink-0 gap-1">
                            <button
                              type="button"
                              disabled={rowDisabled}
                              onClick={() => setEditingEntry(entry)}
                              className="rounded-md border border-(--color-border) px-2 py-1 text-xs text-(--color-text-secondary) transition hover:bg-(--color-bg-app) disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              ערוך
                            </button>
                            <button
                              type="button"
                              disabled={rowDisabled}
                              onClick={() => {
                                deleteScheduleMutation.reset()
                                setDeleteTargetId(entry.id)
                              }}
                              className="rounded-md border border-red-200 px-2 py-1 text-xs text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              מחק
                            </button>
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                </>
              )}
            </section>
          )}
        </div>
      </Drawer>

      <ConfirmDialog
        isOpen={deleteTargetId !== null}
        onClose={handleCloseDeleteDialog}
        onConfirm={handleConfirmDelete}
        title="מחיקת הגדרה"
        message={deleteMessage}
        confirmLabel="מחק"
        variant="danger"
        isLoading={deleteScheduleMutation.isPending}
        error={deleteScheduleMutation.error}
      />
    </>
  )
}
