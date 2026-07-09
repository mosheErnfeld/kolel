import { Switch } from '../ui/Switch'
import { scopeLabel } from '../../utils/bonusLabels'
import {
  addScheduleActionLabel,
  buildReminderSummary,
  EFFECTIVE_FROM_PREFIX,
  formatEffectiveFromLabel,
  noScheduleWarning,
  streamDisabledNotice,
  streamEnabledLabel,
} from '../../utils/reminderLabels'
import { useUpdateStreamMutation } from '../../react-query/reminders'
import type { ReminderStream } from '../../types/reminder.type'

type ReminderCardProps = {
  stream: ReminderStream
  onOpenDrawer: () => void
}

export function ReminderCard({ stream, onOpenDrawer }: ReminderCardProps) {
  const toggleMutation = useUpdateStreamMutation()

  const handleToggle = (next: boolean) => {
    toggleMutation.mutate({ id: stream.id, payload: { enabled: next } })
  }

  const title = stream.bonus?.name ?? 'אונס'
  const scope = stream.bonus ? scopeLabel(stream.bonus.scope) : null
  const effective = stream.effective_schedule
  const frequency = stream.bonus?.frequency ?? null

  const summaryText = effective
    ? buildReminderSummary(effective.reminder_day, frequency, effective.period_target)
    : null

  const effectiveLabel = effective
    ? formatEffectiveFromLabel(effective.effective_from, frequency)
    : null

  return (
    <div
      className={`rounded-xl border border-(--color-border) bg-(--color-bg-surface) p-4 shadow-sm transition ${
        !stream.enabled ? 'opacity-60' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <h3 className="text-base font-semibold text-(--color-text-primary)">{title}</h3>
          {scope && (
            <span className="rounded-full bg-(--color-primary-soft) px-2 py-0.5 text-xs font-medium text-(--color-primary-hover)">
              {scope}
            </span>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className="text-sm font-medium text-(--color-text-secondary)">
            {streamEnabledLabel(stream.enabled)}
          </span>
          <Switch
            checked={stream.enabled}
            onChange={handleToggle}
            disabled={toggleMutation.isPending}
            aria-label={streamEnabledLabel(stream.enabled)}
          />
        </div>
      </div>

      {toggleMutation.error && (
        <button
          type="button"
          onClick={() => toggleMutation.reset()}
          className="mt-2 w-full rounded-md bg-(--color-danger-bg) px-2.5 py-1.5 text-right text-xs text-(--color-danger-text) transition hover:opacity-80"
        >
          שגיאה בעדכון תזכורת: {toggleMutation.error.message}
        </button>
      )}

      {!stream.enabled && (
        <p className="mt-2 text-xs text-(--color-text-muted)">{streamDisabledNotice()}</p>
      )}

      <div className="mt-3 flex flex-col gap-2 text-sm">
        {effective ? (
          <>
            <p className="text-(--color-text-secondary)">{summaryText}</p>
            <p className="text-xs text-(--color-text-muted)">
              {EFFECTIVE_FROM_PREFIX}
              {effectiveLabel}
            </p>
          </>
        ) : (
          <>
            <p className="rounded-md bg-(--color-warning-bg) px-2.5 py-1.5 text-xs text-(--color-warning-text)">
              {noScheduleWarning()}
            </p>
            <button
              type="button"
              onClick={onOpenDrawer}
              className="self-start rounded-lg bg-(--color-primary) px-3 py-1.5 text-xs font-medium text-white transition hover:bg-(--color-primary-hover)"
            >
              {addScheduleActionLabel(frequency)}
            </button>
          </>
        )}
      </div>

      {effective && (
        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={onOpenDrawer}
            className="inline-flex items-center gap-1 rounded-lg border border-(--color-border) px-3 py-1.5 text-sm text-(--color-text-secondary) transition hover:bg-(--color-primary-soft) hover:text-(--color-text-primary)"
          >
            ערוך לוח
            <span aria-hidden="true">←</span>
          </button>
        </div>
      )}
    </div>
  )
}
