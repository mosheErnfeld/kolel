import { useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Modal } from '../ui/Modal'
import { Accordion } from '../ui/Accordion'
import { AccordionItem } from '../ui/AccordionItem'
import { ErrorPanel } from '../ui/ErrorPanel'
import { ConfirmDialog } from '../ui/ConfirmDialog'
import { LoadingPage } from '../LoadingPage'
import { BonusTypeBasicFields } from './BonusTypeBasicFields'
import { BonusTypeOptionsEditor } from './BonusTypeOptionsEditor'
import { BonusTypeSedarimField } from './BonusTypeSedarimField'
import {
  bonusTypesQueries,
  bonusTypesKeys,
  useUpdateBonusTypeMutation,
  useReplaceBonusTypeOptionsMutation,
  useReplaceBonusTypeSedarimMutation,
} from '../../react-query/bonusTypes'
import { sedarimQueries } from '../../react-query/sedarim'
import { ApiError } from '../../api/apiError'
import {
  buildReminderSummary,
  EFFECTIVE_FROM_PREFIX,
  formatEffectiveFromLabel,
  noScheduleWarning,
  streamDisabledNotice,
  streamEnabledLabel,
} from '../../utils/reminderLabels'
import type { BonusFrequency } from '../../types/bonus.type'
import type {
  BonusType,
  BonusTypeFormValues,
  BonusTypePosition,
  BonusTypeReminderSummary,
  UpdateBonusTypePayload,
} from '../../types/bonusType.type'

type BonusTypeEditModalProps = {
  isOpen: boolean
  bonusTypeId: number
  onClose: () => void
  onRequestDelete: (bt: BonusType) => void
  /** סגירת ה-modal + מעבר ל-tab "תזכורות" ב-ManagementPage. */
  onSwitchToRemindersTab: () => void
}

/**
 * חישוב מיקום נוכחי של בונוס ביחס לרשימה ממוינת לפי display_order.
 * - הראשון → start
 * - האחרון → end
 * - באמצע → after <prev_id>
 */
function computeCurrentPosition(
  bonusTypeId: number,
  sortedList: BonusType[],
): BonusTypePosition {
  const idx = sortedList.findIndex((b) => b.id === bonusTypeId)
  if (idx <= 0) return { type: 'start' }
  if (idx === sortedList.length - 1) return { type: 'end' }
  return { type: 'after', after_id: sortedList[idx - 1]!.id }
}

function bonusTypeToFormValues(
  bt: BonusType,
  sortedList: BonusType[],
): BonusTypeFormValues {
  return {
    name: bt.name,
    description: bt.description ?? '',
    frequency: bt.frequency,
    scope: bt.scope,
    value_type: bt.value_type,
    position: computeCurrentPosition(bt.id, sortedList),
    is_active: bt.is_active,
    options: bt.options.map((o) => ({
      id: o.id,
      value: o.value,
      label: o.label,
      display_order: o.display_order,
      is_active: o.is_active,
    })),
    sedarim_ids: bt.sedarim_ids,
    // ערכי-מילוי — לא נשלחים מ-EditModal (העריכה נעשית ב-RemindersTab).
    // אחרי refactor 6.x — `period_target` חי על שורת ה-effective_schedule, לא ב-top-level של reminder.
    reminder_enabled: bt.reminder?.enabled ?? true,
    reminder_day: bt.reminder?.effective_schedule?.reminder_day ?? 25,
    reminder_period_target:
      bt.reminder?.effective_schedule?.period_target ?? 'current',
  }
}

type ReminderSummaryPanelProps = {
  reminder: BonusTypeReminderSummary
  /** תדירות ה-bonus — נדרשת ל-`buildReminderSummary` כדי לבחור טקסט נכון. */
  frequency: BonusFrequency
  onSwitchToRemindersTab: () => void
}

function ReminderSummaryPanel({
  reminder,
  frequency,
  onSwitchToRemindersTab,
}: ReminderSummaryPanelProps) {
  const effective = reminder.effective_schedule
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1 rounded-lg border border-(--color-border) bg-(--color-bg-app) p-3 text-sm">
        <div className="flex items-center gap-2">
          <span className="text-(--color-text-secondary)">סטטוס:</span>
          <span className="font-medium text-(--color-text-primary)">
            {streamEnabledLabel(reminder.enabled)}
          </span>
        </div>
        {!reminder.enabled && (
          <p className="text-xs text-(--color-text-muted)">{streamDisabledNotice()}</p>
        )}
        {effective ? (
          <>
            <div className="text-(--color-text-primary)">
              {buildReminderSummary(
                effective.reminder_day,
                frequency,
                effective.period_target,
              )}
            </div>
            <div className="text-xs text-(--color-text-muted)">
              {EFFECTIVE_FROM_PREFIX}
              {formatEffectiveFromLabel(effective.effective_from, frequency)}
            </div>
          </>
        ) : (
          <div className="rounded-md bg-(--color-warning-bg) px-2.5 py-1.5 text-xs text-(--color-warning-text)">
            {noScheduleWarning()}
          </div>
        )}
      </div>
      <p className="text-xs text-(--color-text-muted)">
        לעריכה — מעבר לטאב תזכורות.
      </p>
      <div className="flex justify-end">
        <button
          type="button"
          onClick={onSwitchToRemindersTab}
          className="inline-flex items-center justify-center rounded-lg bg-(--color-primary) px-3 py-1.5 text-xs font-medium text-white transition hover:bg-(--color-primary-hover)"
        >
          פתח טאב תזכורות
        </button>
      </div>
    </div>
  )
}

type SaveSectionButtonProps = {
  onClick: () => void
  isPending: boolean
  isDirty: boolean
  label: string
}

function SaveSectionButton({
  onClick,
  isPending,
  isDirty,
  label,
}: SaveSectionButtonProps) {
  return (
    <div className="mt-2 flex justify-end border-t border-(--color-border) pt-3">
      <button
        type="button"
        onClick={onClick}
        disabled={isPending || !isDirty}
        className="rounded-lg bg-(--color-primary) px-3 py-1.5 text-xs font-medium text-white transition hover:bg-(--color-primary-hover) disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending ? 'שומר...' : label}
      </button>
    </div>
  )
}

export function BonusTypeEditModal({
  isOpen,
  bonusTypeId,
  onClose,
  onRequestDelete,
  onSwitchToRemindersTab,
}: BonusTypeEditModalProps) {
  const queryClient = useQueryClient()
  const sedarimListQ = useQuery(sedarimQueries.list())
  const bonusTypesListQ = useQuery(bonusTypesQueries.list())
  const bonusTypeQ = useQuery({
    ...bonusTypesQueries.detail(bonusTypeId),
    placeholderData: () => {
      const list = queryClient.getQueryData<BonusType[]>(bonusTypesKeys.list())
      return list?.find((b) => b.id === bonusTypeId)
    },
  })

  const updateMutation = useUpdateBonusTypeMutation()
  const replaceOptionsMutation = useReplaceBonusTypeOptionsMutation()
  const replaceSedarimMutation = useReplaceBonusTypeSedarimMutation()

  const sortedBonusTypes = useMemo(
    () =>
      (bonusTypesListQ.data ?? [])
        .slice()
        .sort(
          (a, b) =>
            a.display_order - b.display_order || a.name.localeCompare(b.name),
        ),
    [bonusTypesListQ.data],
  )

  const existingBonusesForPicker = useMemo(
    () => sortedBonusTypes.map((b) => ({ id: b.id, name: b.name })),
    [sortedBonusTypes],
  )

  const {
    register,
    control,
    handleSubmit,
    watch,
    reset,
    getValues,
    setError,
    clearErrors,
    formState: { errors, dirtyFields },
  } = useForm<BonusTypeFormValues>({
    defaultValues: bonusTypeQ.data
      ? bonusTypeToFormValues(bonusTypeQ.data, sortedBonusTypes)
      : undefined,
  })

  useEffect(() => {
    if (bonusTypeQ.data) {
      reset(bonusTypeToFormValues(bonusTypeQ.data, sortedBonusTypes))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bonusTypeQ.dataUpdatedAt])

  useEffect(() => {
    if (!isOpen) {
      updateMutation.reset()
      replaceOptionsMutation.reset()
      replaceSedarimMutation.reset()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen])

  const valueType = watch('value_type')
  const data = bonusTypeQ.data
  const reportsCount = data?.reports_count ?? 0
  const hasReports = reportsCount > 0
  const sedarimWithReports = data?.sedarim_with_reports ?? []

  const basicsDirty = !!(
    dirtyFields.name ||
    dirtyFields.description ||
    dirtyFields.frequency ||
    dirtyFields.scope ||
    dirtyFields.value_type ||
    dirtyFields.position ||
    dirtyFields.is_active
  )
  const optionsDirty = !!dirtyFields.options
  const sedarimDirty = !!dirtyFields.sedarim_ids
  const isDirty = basicsDirty || optionsDirty || sedarimDirty

  const [showCloseConfirm, setShowCloseConfirm] = useState(false)
  const [pendingSedarimConfirm, setPendingSedarimConfirm] = useState<{
    soonInactiveNames: string[]
  } | null>(null)

  const submitBasics = handleSubmit(async (values) => {
    const payload: UpdateBonusTypePayload = {
      name: values.name.trim(),
      description: values.description.trim() || null,
      is_active: values.is_active,
    }
    if (dirtyFields.position) {
      payload.position = values.position
    }
    if (!hasReports) {
      payload.frequency = values.frequency
      payload.scope = values.scope
      payload.value_type = values.value_type
    }
    try {
      await updateMutation.mutateAsync({ id: bonusTypeId, payload })
    } catch (err) {
      if (err instanceof ApiError && err.fields) {
        Object.entries(err.fields).forEach(([field, message]) => {
          setError(field as keyof BonusTypeFormValues, { message: String(message) })
        })
      }
    }
  })

  const submitOptions = handleSubmit(async (values) => {
    try {
      await replaceOptionsMutation.mutateAsync({
        id: bonusTypeId,
        payload: {
          options: values.options.map((o) => ({
            value: o.value.trim(),
            label: o.label.trim(),
            display_order: o.display_order,
            is_active: o.is_active,
          })),
        },
      })
    } catch (err) {
      if (err instanceof ApiError && err.fields) {
        Object.entries(err.fields).forEach(([field, message]) => {
          if (field === 'options') {
            setError('options', { message: String(message) })
          }
        })
      }
    }
  })

  /**
   * שמירה מאוחדת של basics + options. שני ה-mutations independent — אם basics
   * נכשל, options עדיין מנסה (המשתמש יראה את שתי השגיאות במידת הצורך).
   */
  const handleSaveBasicsSection = async () => {
    clearErrors()
    if (basicsDirty) await submitBasics()
    if (optionsDirty) await submitOptions()
  }

  const performSaveSedarim = async (sederIds: number[]) => {
    try {
      await replaceSedarimMutation.mutateAsync({
        id: bonusTypeId,
        payload: { seder_ids: sederIds },
      })
    } catch {
      // generic error displayed via mutation.error below
    }
  }

  const handleSaveSedarim = () => {
    clearErrors()
    const values = getValues()
    const currentIds = new Set(values.sedarim_ids)
    const previousIds = new Set(data?.sedarim_ids ?? [])
    const removed = [...previousIds].filter((id) => !currentIds.has(id))
    const removedWithReports = removed.filter((id) =>
      sedarimWithReports.includes(id),
    )

    if (removedWithReports.length > 0) {
      const sederNameById = new Map(
        (sedarimListQ.data ?? []).map((s) => [s.id, s.name]),
      )
      const soonInactiveNames = removedWithReports.map(
        (id) => sederNameById.get(id) ?? `סדר #${id}`,
      )
      setPendingSedarimConfirm({ soonInactiveNames })
      return
    }

    void performSaveSedarim(values.sedarim_ids)
  }

  const handleConfirmSedarimDeactivate = async () => {
    const values = getValues()
    setPendingSedarimConfirm(null)
    await performSaveSedarim(values.sedarim_ids)
  }

  const basicsError = updateMutation.error as ApiError | null
  const optionsError = replaceOptionsMutation.error as ApiError | null
  const sedarimError = replaceSedarimMutation.error as ApiError | null

  const sectionPending =
    updateMutation.isPending || replaceOptionsMutation.isPending
  const sectionDirty = basicsDirty || optionsDirty

  const title = data ? `עריכת סוג בונוס: ${data.name}` : 'עריכת סוג בונוס'

  const handleRequestClose = () => {
    if (isDirty) setShowCloseConfirm(true)
    else onClose()
  }

  const optionsSlot =
    valueType === 'select' ? (
      <div className="flex flex-col gap-2 rounded-lg border border-(--color-border) bg-(--color-bg-app) p-3">
        <h5 className="text-xs font-semibold text-(--color-text-primary)">אופציות</h5>
        {optionsError && (
          <ErrorPanel message={optionsError.message} variant="compact" />
        )}
        <BonusTypeOptionsEditor
          control={control}
          register={register}
          errors={errors}
        />
      </div>
    ) : null

  return (
    <>
      <Modal isOpen={isOpen} onClose={handleRequestClose} title={title}>
        {!data ? (
          <LoadingPage message="טוען סוג בונוס..." />
        ) : (
          <div className="flex flex-col gap-4">
            {hasReports && (
              <div className="rounded-md bg-(--color-primary-soft) px-3 py-2 text-xs text-(--color-text-secondary)">
                קיימים {reportsCount} דיווחים לסוג זה. שדות "תדירות", "scope" ו"סוג ערך" נעולים.
              </div>
            )}

            <Accordion>
              <AccordionItem title="פרטים בסיסיים" defaultOpen>
                <div className="flex flex-col gap-3">
                  {basicsError && !basicsError.fields && (
                    <ErrorPanel message={basicsError.message} variant="compact" />
                  )}
                  <BonusTypeBasicFields
                    register={register}
                    control={control}
                    errors={errors}
                    disabledLockedFields={hasReports}
                    existingBonuses={existingBonusesForPicker}
                    currentId={bonusTypeId}
                    slotBeforeDescription={optionsSlot}
                  />
                  <SaveSectionButton
                    onClick={handleSaveBasicsSection}
                    isPending={sectionPending}
                    isDirty={sectionDirty}
                    label="שמור"
                  />
                </div>
              </AccordionItem>

              <AccordionItem title="שיוך לסדרים">
                <div className="flex flex-col gap-3">
                  {sedarimError && (
                    <ErrorPanel message={sedarimError.message} variant="compact" />
                  )}
                  <BonusTypeSedarimField
                    control={control}
                    sedarimWithReports={sedarimWithReports}
                  />
                  <SaveSectionButton
                    onClick={handleSaveSedarim}
                    isPending={replaceSedarimMutation.isPending}
                    isDirty={sedarimDirty}
                    label="שמור שיוך"
                  />
                </div>
              </AccordionItem>

              {data.reminder && (
                <AccordionItem title="תזכורת">
                  <ReminderSummaryPanel
                    reminder={data.reminder}
                    frequency={data.frequency}
                    onSwitchToRemindersTab={onSwitchToRemindersTab}
                  />
                </AccordionItem>
              )}
            </Accordion>

            <div className="flex items-center justify-between border-t border-(--color-border) pt-4">
              <button
                type="button"
                onClick={() => onRequestDelete(data)}
                className="inline-flex items-center justify-center rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50"
              >
                מחק סוג בונוס
              </button>
              <button
                type="button"
                onClick={handleRequestClose}
                className="inline-flex items-center justify-center rounded-lg border border-(--color-border) bg-(--color-bg-surface) px-4 py-2 text-sm font-medium text-(--color-text-secondary) transition hover:bg-(--color-primary-soft)"
              >
                סגור
              </button>
            </div>
          </div>
        )}
      </Modal>

      {showCloseConfirm && (
        <ConfirmDialog
          isOpen
          onClose={() => setShowCloseConfirm(false)}
          onConfirm={() => {
            setShowCloseConfirm(false)
            onClose()
          }}
          title="שינויים לא שמורים"
          message="יש שינויים שלא נשמרו בעריכת סוג הבונוס. לסגור בכל זאת?"
          confirmLabel="סגור בלי לשמור"
          cancelLabel="חזור לעריכה"
          variant="danger"
        />
      )}

      {pendingSedarimConfirm && (
        <ConfirmDialog
          isOpen
          onClose={() => setPendingSedarimConfirm(null)}
          onConfirm={handleConfirmSedarimDeactivate}
          title="השבתת שיוך לסדרים"
          message={
            <div className="flex flex-col gap-2">
              <p>
                לסדרים הבאים יש דיווחים קיימים, ולכן הם יושבתו (is_active=0) במקום
                שיימחקו לחלוטין:
              </p>
              <ul className="list-disc ps-5 text-(--color-text-primary)">
                {pendingSedarimConfirm.soonInactiveNames.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
              <p>
                הבונוס לא יוצג בסדרים האלו לדיווחים חדשים, אבל הדיווחים הקיימים
                יישמרו במערכת. להמשיך?
              </p>
            </div>
          }
          confirmLabel="כן, השבת"
          cancelLabel="ביטול"
          variant="danger"
          isLoading={replaceSedarimMutation.isPending}
        />
      )}
    </>
  )
}
