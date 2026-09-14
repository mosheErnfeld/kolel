import { useMemo, useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'
import type { ApiError } from '../../../api/apiError'
import { ACTIVITY_DAYS_COPY } from '../../../constants/activityDaysCopy'
import { WEEK_DAY_ORDER } from '../../../constants/calendarStatus'
import { useFormServerErrors } from '../../../hooks/useFormServerErrors'
import type { PatternDays, WeekDayKey } from '../../../types/calendar.type'
import {
  computeEffectiveFrom,
  diffPatternDays,
  firstOccurrenceOnOrAfter,
  formatActivityDaysModalTitle,
  formatChangeLines,
  formatFirstDefinitionEffect,
  formatFromDateLabel,
  patternDaysEqual,
} from '../../../utils/activityDaysHelpers'
import { addDaysISO, formatDayMonth, todayISO } from '../../../utils/time'
import { FormError } from '../../ui/FormError'
import { FormField } from '../../ui/FormField'
import { FormFooter } from '../../ui/FormFooter'
import { formInputClass } from '../../ui/formStyles'
import { Modal } from '../../ui/Modal'
import { SederActivityDaysStrip } from './SederActivityDaysStrip'

export type ActivityDaysModalMode = 'create' | 'editPending' | 'firstDefinition'

type ActivityDaysFormValues = {
  days: PatternDays
  effective_from: string
}

type SederActivityDaysModalProps = {
  isOpen: boolean
  onClose: () => void
  mode: ActivityDaysModalMode
  sederName: string
  isSederActive: boolean
  currentDays: PatternDays
  initialDays: PatternDays
  lockedEffectiveFrom?: string
  isSubmitting: boolean
  error: ApiError | null
  onSubmit: (args: { days: PatternDays; effectiveFrom: string }) => Promise<void>
  onRequestCancelPending?: () => void
}

function hasDayDiff(days: ReturnType<typeof diffPatternDays>): boolean {
  return days.added.length > 0 || days.removed.length > 0
}

function resolveEffectiveFrom(
  mode: ActivityDaysModalMode,
  effectiveFromField: string,
  diff: ReturnType<typeof diffPatternDays>,
  lockedEffectiveFrom: string | undefined,
): string | null {
  if (mode === 'editPending') return lockedEffectiveFrom ?? null
  if (mode === 'firstDefinition') return effectiveFromField || null
  return computeEffectiveFrom(diff, effectiveFromField || addDaysISO(todayISO(), 1))
}

export function SederActivityDaysModal({
  isOpen,
  onClose,
  mode,
  sederName,
  isSederActive,
  currentDays,
  initialDays,
  lockedEffectiveFrom,
  isSubmitting,
  error,
  onSubmit,
  onRequestCancelPending,
}: SederActivityDaysModalProps) {
  const [customDateOpen, setCustomDateOpen] = useState(false)
  const tomorrow = addDaysISO(todayISO(), 1)

  const { control, handleSubmit, register, setValue, setError, formState } =
    useForm<ActivityDaysFormValues>({
      defaultValues: {
        days: { ...initialDays },
        effective_from: mode === 'firstDefinition' ? todayISO() : '',
      },
    })

  useFormServerErrors(error, setError, ['effective_from'])

  const watchedDays = useWatch({ control, name: 'days' }) ?? initialDays
  const effectiveFromField = useWatch({ control, name: 'effective_from' }) ?? ''

  const diffFromCurrent = useMemo(
    () => diffPatternDays(currentDays, watchedDays),
    [currentDays, watchedDays],
  )
  const isDirty = !patternDaysEqual(watchedDays, initialDays)
  const returnsToCurrent =
    mode === 'editPending' && patternDaysEqual(watchedDays, currentDays)
  const allDaysOff = !WEEK_DAY_ORDER.some((key) => watchedDays[key])

  const effectiveFrom = resolveEffectiveFrom(
    mode,
    effectiveFromField,
    diffFromCurrent,
    lockedEffectiveFrom,
  )

  const dayNotes = useMemo(() => {
    if (!effectiveFrom || !hasDayDiff(diffFromCurrent)) return undefined
    const notes: Partial<Record<WeekDayKey, string>> = {}
    for (const day of [...diffFromCurrent.added, ...diffFromCurrent.removed]) {
      notes[day] = formatFromDateLabel(
        firstOccurrenceOnOrAfter(day, effectiveFrom),
      )
    }
    return notes
  }, [diffFromCurrent, effectiveFrom])

  const earlierThanAnchor = useMemo(() => {
    if (mode !== 'editPending' || !lockedEffectiveFrom) return false
    if (!hasDayDiff(diffFromCurrent)) return false
    for (const day of [...diffFromCurrent.added, ...diffFromCurrent.removed]) {
      const naturalDate = firstOccurrenceOnOrAfter(day, tomorrow)
      if (naturalDate < lockedEffectiveFrom) return true
    }
    return false
  }, [diffFromCurrent, lockedEffectiveFrom, mode, tomorrow])

  const saveDisabled =
    mode === 'firstDefinition'
      ? !effectiveFromField
      : mode === 'editPending'
        ? !isDirty
        : !isDirty || !effectiveFrom

  const effectLines: string[] = []
  if (mode === 'firstDefinition' && effectiveFrom) {
    effectLines.push(formatFirstDefinitionEffect(effectiveFrom))
  } else if (returnsToCurrent) {
    effectLines.push(ACTIVITY_DAYS_COPY.modal.returnsToCurrent)
  } else if (hasDayDiff(diffFromCurrent) && effectiveFrom) {
    effectLines.push(...formatChangeLines(effectiveFrom, diffFromCurrent))
  }

  const handleToggleCustomDate = () => {
    if (customDateOpen) setValue('effective_from', '')
    setCustomDateOpen(!customDateOpen)
  }

  const onFormSubmit = handleSubmit(async (values) => {
    if (mode === 'editPending' && patternDaysEqual(values.days, currentDays)) {
      onRequestCancelPending?.()
      return
    }
    const from = resolveEffectiveFrom(
      mode,
      values.effective_from,
      diffPatternDays(currentDays, values.days),
      lockedEffectiveFrom,
    )
    if (!from) return
    await onSubmit({ days: values.days, effectiveFrom: from })
  })

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={formatActivityDaysModalTitle(mode, sederName)}
    >
      <form className="flex flex-col gap-5" noValidate onSubmit={onFormSubmit}>
        {!isSederActive ? (
          <p className="text-xs text-(--color-text-muted)">
            {ACTIVITY_DAYS_COPY.modal.inactiveSeder}
          </p>
        ) : null}
        {mode === 'firstDefinition' ? (
          <p className="text-xs text-(--color-text-muted)">
            {ACTIVITY_DAYS_COPY.modal.firstDefinition}
          </p>
        ) : null}

        <div className="flex flex-col gap-2">
          <Controller
            control={control}
            name="days"
            render={({ field }) => (
              <SederActivityDaysStrip
                value={field.value}
                onChange={field.onChange}
                disabled={isSubmitting}
                dayNotes={dayNotes}
                size="md"
              />
            )}
          />
          {effectLines.map((line) => (
            <p key={line} className="text-sm text-(--color-text-primary)">
              {line}
            </p>
          ))}
          {allDaysOff ? (
            <p className="text-sm text-(--color-text-primary)">
              {ACTIVITY_DAYS_COPY.modal.allDaysOff}
            </p>
          ) : null}
          {earlierThanAnchor ? (
            <p className="text-xs text-(--color-text-muted)">
              {ACTIVITY_DAYS_COPY.modal.earlierThanAnchor}
            </p>
          ) : null}
        </div>

        {mode === 'editPending' && lockedEffectiveFrom ? (
          <div className="flex flex-col gap-1">
            <p className="text-xs text-(--color-text-muted)">
              {`חל מ-${formatDayMonth(lockedEffectiveFrom)}`}
            </p>
            <p className="text-xs text-(--color-text-muted)">
              {ACTIVITY_DAYS_COPY.modal.lockedDateHint}
            </p>
          </div>
        ) : null}

        {mode === 'create' ? (
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={handleToggleCustomDate}
              className="inline-flex w-fit items-center gap-1 text-sm text-(--color-text-secondary) transition hover:text-(--color-primary)"
            >
              <ChevronLeft
                size={14}
                strokeWidth={2.5}
                className={`transition-transform duration-200 ${customDateOpen ? '-rotate-90' : ''}`}
              />
              {ACTIVITY_DAYS_COPY.modal.customDateSection}
            </button>
            {customDateOpen ? (
              <FormField label="" error={formState.errors.effective_from}>
                <input
                  type="date"
                  min={tomorrow}
                  disabled={isSubmitting}
                  className={formInputClass}
                  {...register('effective_from', {
                    validate: (value) => {
                      if (!value) return true
                      if (value < tomorrow)
                        return ACTIVITY_DAYS_COPY.modal.customDateTooEarly
                      return true
                    },
                  })}
                />
              </FormField>
            ) : null}
          </div>
        ) : null}

        {mode === 'firstDefinition' ? (
          <FormField
            label={ACTIVITY_DAYS_COPY.modal.effectiveFromLabel}
            error={formState.errors.effective_from}
          >
            <input
              type="date"
              max={todayISO()}
              disabled={isSubmitting}
              className={formInputClass}
              {...register('effective_from', {
                validate: (value) => {
                  if (value && value > todayISO()) {
                    return ACTIVITY_DAYS_COPY.modal.firstDefinitionDateTooLate
                  }
                  return true
                },
              })}
            />
          </FormField>
        ) : null}

        <FormError error={error} />

        {mode === 'create' || mode === 'editPending' ? (
          <p className="text-xs text-(--color-text-muted)">
            {ACTIVITY_DAYS_COPY.modal.oneOffRedirect}{' '}
            <Link
              to="/calendar"
              className="font-medium text-(--color-primary) transition hover:underline"
            >
              {ACTIVITY_DAYS_COPY.modal.openCalendarLink}
            </Link>
          </p>
        ) : null}

        <FormFooter
          onCancel={onClose}
          isSubmitting={isSubmitting}
          submitLabel={
            returnsToCurrent
              ? ACTIVITY_DAYS_COPY.cancelPending.confirm
              : ACTIVITY_DAYS_COPY.modal.save
          }
          disabled={returnsToCurrent ? false : saveDisabled}
        />
      </form>
    </Modal>
  )
}
