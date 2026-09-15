import { Controller, useForm, useWatch } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { ACTIVITY_DAYS_COPY } from '../../../constants/activityDaysCopy'
import type { ActivityDaysChange, PatternDays } from '../../../types/calendar.type'
import { formatActivityDaysTitle } from '../../../utils/calendarHelpers'
import { patternDaysEqual } from '../../../utils/activityDaysHelpers'
import { FormFooter } from '../../ui/FormFooter'
import { Modal } from '../../ui/Modal'
import { SederActivityDaysStrip } from './SederActivityDaysStrip'

type ActivityDaysFormValues = {
  days: PatternDays
}

type SederActivityDaysModalProps = {
  isOpen: boolean
  onClose: () => void
  sederName: string
  currentDays: PatternDays
  initialDays: PatternDays
  describeChange: (chosen: PatternDays) => ActivityDaysChange
  onRequestConfirm: (days: PatternDays) => void
}

export function SederActivityDaysModal({
  isOpen,
  onClose,
  sederName,
  currentDays,
  initialDays,
  describeChange,
  onRequestConfirm,
}: SederActivityDaysModalProps) {
  const { control, handleSubmit } = useForm<ActivityDaysFormValues>({
    defaultValues: { days: { ...initialDays } },
  })

  const watched = useWatch({ control, name: 'days' })
  const change = describeChange(watched)
  const saveDisabled = patternDaysEqual(watched, currentDays)

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={formatActivityDaysTitle(sederName)}
    >
      <form
        className="flex flex-col gap-5"
        noValidate
        onSubmit={handleSubmit((values) => onRequestConfirm(values.days))}
      >
        <div className="flex flex-col gap-2">
          <Controller
            control={control}
            name="days"
            render={({ field }) => (
              <SederActivityDaysStrip
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
          <div className="flex min-h-5 flex-col gap-1">
            {change.lines.map((line) => (
              <p key={line} className="text-sm text-(--color-text-primary)">
                {line}
              </p>
            ))}
          </div>
        </div>

        <p className="text-xs text-(--color-text-muted)">
          {ACTIVITY_DAYS_COPY.modal.oneOffRedirect}{' '}
          <Link
            to="/calendar"
            className="font-medium text-(--color-primary) transition hover:underline"
          >
            {ACTIVITY_DAYS_COPY.modal.openCalendarLink}
          </Link>
        </p>

        <FormFooter
          onCancel={onClose}
          isSubmitting={false}
          submitLabel={ACTIVITY_DAYS_COPY.modal.save}
          disabled={saveDisabled}
        />
      </form>
    </Modal>
  )
}
