import { useState, useEffect, useMemo, useRef } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { useQuery } from '@tanstack/react-query'
import { Loader2, Pencil } from 'lucide-react'
import { Modal } from '../ui/Modal'
import { StatusBadge } from './StatusBadge'
import { authorizedPhonesQueries } from '../../react-query/authorizedPhones'
import { useIsraelNowTick } from '../../hooks/useIsraelNowTick'
import {
  formatGrantTime,
  getPhoneStatusBadgeFromPhone,
  getPhoneGrantStatus,
  getGrantBadge,
  DURATION_PRESETS,
  serverDatetimeToInputValue,
  instantToIsraelLocal,
  computeGrantDatetimeFromBase,
  formatLocalMinutePreview,
  formatGrantStartFromServer,
  formatGrantExpiryFromServer,
  formatGrantStartFromInput,
  formatGrantExpiryFromInput,
  GRANT_DURATION_MODE_LABEL,
  GRANT_EXPIRY_DATETIME_MODE_LABEL,
} from '../../utils/grantUtils'
import { formatFullName } from '../../utils/name'
import type { AuthorizedPhone } from '../../types/authorizedPhone.type'
import type { ApiError } from '../../api/apiError'

// ─── types ───────────────────────────────────────────────────────────────────

type ChangeExpiryMode = 'duration' | 'datetime'

type AuthorizedPhoneDetailModalProps = {
  isOpen: boolean
  phone: AuthorizedPhone
  onClose: () => void
  onDeactivate: () => Promise<void> | void
  onAddGrant: () => void
  onExtendGrant: (grantId: number, newExpiresAt: string) => Promise<boolean>
  onCancelScheduledGrant: () => Promise<boolean>
  onUpdateScheduledGrant: (
    grantId: number,
    payload: { valid_from: string; expires_at: string | null },
  ) => Promise<boolean>
  onUpdateDescription: (description: string) => Promise<void>
  onUpdatePhone: (newPhone: string) => Promise<boolean>
  onDeletePhone: () => Promise<boolean>
  isDeactivating?: boolean
  deactivateError?: ApiError | null
  isExtending?: boolean
  extendError?: ApiError | null
  isCancelingScheduled?: boolean
  cancelScheduledError?: ApiError | null
  isUpdatingScheduled?: boolean
  updateScheduledError?: ApiError | null
  isSavingPhone?: boolean
  updatePhoneError?: ApiError | null
  isDeletingPhone?: boolean
  deletePhoneError?: ApiError | null
  onClearPhoneErrors: () => void
}

type DescFormValues = {
  description: string
}

type PhoneFormValues = {
  phone: string
  confirmChange: boolean
}

type ChangeExpiryFormValues = {
  mode: ChangeExpiryMode
  presetMinutes: number
  customMinutes: string
  datetime: string
}

type ScheduledFormValues = {
  validFrom: string
  expiryMode: ChangeExpiryMode
  expiryPreset: number
  expiryCustom: string
  expiryDatetime: string
}

// ─── constants ────────────────────────────────────────────────────────────────

const PHONE_PATTERN = /^\d{7,15}$/

function formatPhoneError(
  err: ApiError | null,
  field: 'phone' | 'description' = 'phone',
): string | null {
  if (!err) return null
  if (err.code === 'PHONE_ALREADY_EXISTS') return 'מספר זה כבר קיים במערכת'
  if (err.code === 'PHONE_HAS_USAGE') return 'המספר שימש לדיווחי נוכחות'
  return err.fields?.[field] ?? err.message
}

const INPUT_CLASS =
  'w-full rounded-lg border border-(--color-border) bg-(--color-bg-surface) px-3 py-2 text-sm text-(--color-text-primary) outline-none transition focus:border-(--color-primary) focus:ring-2 focus:ring-(--color-primary-soft)'

// ─── component ────────────────────────────────────────────────────────────────

export function AuthorizedPhoneDetailModal({
  isOpen,
  phone,
  onClose,
  onDeactivate,
  onAddGrant,
  onExtendGrant,
  onCancelScheduledGrant,
  onUpdateScheduledGrant,
  onUpdateDescription,
  onUpdatePhone,
  onDeletePhone,
  isDeactivating = false,
  deactivateError = null,
  isExtending = false,
  extendError = null,
  isCancelingScheduled = false,
  cancelScheduledError = null,
  isUpdatingScheduled = false,
  updateScheduledError = null,
  isSavingPhone = false,
  updatePhoneError = null,
  isDeletingPhone = false,
  deletePhoneError = null,
  onClearPhoneErrors,
}: AuthorizedPhoneDetailModalProps) {
  // ─── UI state ──────────────────────────────────────────────────────────────
  const [editDesc, setEditDesc] = useState(false)
  const [editPhone, setEditPhone] = useState(false)
  const [confirmDeletePhone, setConfirmDeletePhone] = useState(false)
  const [confirmDeactivate, setConfirmDeactivate] = useState(false)
  const [showChangeExpiry, setShowChangeExpiry] = useState(false)
  const [showEditScheduled, setShowEditScheduled] = useState(false)
  const [confirmCancelScheduled, setConfirmCancelScheduled] = useState(false)
  // שגיאת "עבר" שהתגלתה בזמן השליחה (תרחיש "now" שהתיישן בזמן שהפאנל היה פתוח)
  const [submitPastError, setSubmitPastError] = useState(false)
  const [scheduledStartPastError, setScheduledStartPastError] = useState(false)
  const [scheduledExpiryInvalidError, setScheduledExpiryInvalidError] = useState(false)

  // ─── description form ──────────────────────────────────────────────────────
  const {
    register: registerDesc,
    handleSubmit: handleSubmitDesc,
    reset: resetDesc,
  } = useForm<DescFormValues>({ defaultValues: { description: '' } })

  // ─── phone edit form (Slice 5) ─────────────────────────────────────────────
  const {
    register: registerPhone,
    handleSubmit: handleSubmitPhone,
    reset: resetPhone,
    watch: watchPhone,
    formState: { errors: phoneFormErrors },
  } = useForm<PhoneFormValues>({
    defaultValues: { phone: '', confirmChange: false },
  })

  const phoneConfirmChecked = watchPhone('confirmChange')

  // ─── change expiry form ────────────────────────────────────────────────────
  const {
    register: registerChangeExpiry,
    handleSubmit: handleSubmitChangeExpiry,
    watch: watchChangeExpiry,
    reset: resetChangeExpiry,
    control: controlChangeExpiry,
  } = useForm<ChangeExpiryFormValues>({
    defaultValues: { mode: 'datetime', presetMinutes: 10, customMinutes: '', datetime: '' },
  })

  // ─── scheduled grant edit form (Slice 4) ───────────────────────────────────
  const {
    register: registerScheduled,
    handleSubmit: handleSubmitScheduled,
    watch: watchScheduled,
    reset: resetScheduled,
    control: controlScheduled,
  } = useForm<ScheduledFormValues>({
    defaultValues: {
      validFrom: '',
      expiryMode: 'datetime',
      expiryPreset: 10,
      expiryCustom: '',
      expiryDatetime: '',
    },
  })

  const changeExpiryMode = watchChangeExpiry('mode')
  const changeExpiryDatetime = watchChangeExpiry('datetime')
  const changeExpiryPresetMinutes = watchChangeExpiry('presetMinutes')
  const changeExpiryCustomMinutes = watchChangeExpiry('customMinutes')

  // איפוס שגיאת ה"עבר" בכל שינוי בערך הנבחר
  useEffect(() => {
    setSubmitPastError(false)
  }, [changeExpiryMode, changeExpiryDatetime, changeExpiryPresetMinutes, changeExpiryCustomMinutes])

  useEffect(() => {
    setEditPhone(false)
    setConfirmDeletePhone(false)
    resetPhone({ phone: phone.phone, confirmChange: false })
  }, [phone.id, phone.phone, resetPhone])

  // ─── grants query ──────────────────────────────────────────────────────────
  const { data: grants, isLoading: grantsLoading, isError: grantsError } = useQuery({
    ...authorizedPhonesQueries.grants(phone.id),
    enabled: isOpen,
  })

  const { data: usage, isLoading: usageLoading, isError: usageError } = useQuery({
    ...authorizedPhonesQueries.usage(phone.id),
    enabled: isOpen,
  })

  const hasUsage = usage?.has_usage ?? false

  const now = useIsraelNowTick()

  // ─── derived ───────────────────────────────────────────────────────────────
  const badge = getPhoneStatusBadgeFromPhone(phone, now)
  const grantStatus = getPhoneGrantStatus(phone, now)
  const isPanelOpen =
    confirmDeactivate || showChangeExpiry || showEditScheduled || confirmCancelScheduled
  const statusRef = useRef(grantStatus)
  useEffect(() => {
    if (!isPanelOpen) statusRef.current = grantStatus
  }, [isPanelOpen, grantStatus])
  // הרשאה שפגה (live) אינה ניתנת לפעולה - גם אם ה-snapshot עדיין מחזיק effective_grant_id
  const hasActionableGrant = !!phone.effective_grant_id && grantStatus !== 'ended'
  // ה-freeze מחליק מעברים future→active/ending בזמן עריכה, אך לעולם לא מסתיר פקיעה (ended)
  const effectiveStatus =
    grantStatus === 'ended' ? 'ended' : isPanelOpen ? statusRef.current : grantStatus
  const isActivePermanent =
    hasActionableGrant && !phone.effective_grant_expires_at

  // אם ההרשאה פגה בזמן שפאנל פעולה פתוח - לסגור אותו (אין מה לעשות על הרשאה שפגה)
  useEffect(() => {
    if (grantStatus === 'ended') {
      setShowChangeExpiry(false)
      setConfirmDeactivate(false)
    }
  }, [grantStatus])

  const scheduledValidFrom = watchScheduled('validFrom')
  const scheduledExpiryMode = watchScheduled('expiryMode')
  const scheduledExpiryPreset = watchScheduled('expiryPreset')
  const scheduledExpiryCustom = watchScheduled('expiryCustom')
  const scheduledExpiryDatetime = watchScheduled('expiryDatetime')

  const validFromLocal = scheduledValidFrom ? scheduledValidFrom.slice(0, 16) : ''

  const scheduledExpiryLocal = useMemo(() => {
    if (!validFromLocal) return ''
    const minutes =
      scheduledExpiryPreset === -1 ? Number(scheduledExpiryCustom) || 10 : scheduledExpiryPreset
    return computeGrantDatetimeFromBase(
      validFromLocal,
      scheduledExpiryMode,
      minutes,
      scheduledExpiryDatetime,
    )
  }, [
    validFromLocal,
    scheduledExpiryMode,
    scheduledExpiryPreset,
    scheduledExpiryCustom,
    scheduledExpiryDatetime,
  ])

  const isScheduledStartInvalid = !validFromLocal || validFromLocal <= now
  const isScheduledExpiryInvalid =
    !scheduledExpiryLocal || scheduledExpiryLocal <= validFromLocal

  useEffect(() => {
    setScheduledStartPastError(false)
    setScheduledExpiryInvalidError(false)
  }, [
    scheduledValidFrom,
    scheduledExpiryMode,
    scheduledExpiryPreset,
    scheduledExpiryCustom,
    scheduledExpiryDatetime,
  ])

  const currentExpiryLocal = useMemo(
    () => serverDatetimeToInputValue(phone.effective_grant_expires_at),
    [phone.effective_grant_expires_at],
  )

  const newExpiryLocal = useMemo(() => {
    const minutes =
      changeExpiryPresetMinutes === -1
        ? Number(changeExpiryCustomMinutes) || 10
        : changeExpiryPresetMinutes
    return computeGrantDatetimeFromBase(
      now,
      changeExpiryMode,
      minutes,
      changeExpiryDatetime,
    )
  }, [
    now,
    changeExpiryMode,
    changeExpiryDatetime,
    changeExpiryPresetMinutes,
    changeExpiryCustomMinutes,
  ])

  const isExpiryInPast = !!newExpiryLocal && newExpiryLocal <= now

  // הערת קיצור רכה - רק כשהערך חוקי (לא בעבר) אך מוקדם מהסיום הנוכחי
  const isShorteningExpiry = useMemo(() => {
    if (!currentExpiryLocal || !newExpiryLocal) return false
    if (newExpiryLocal <= now) return false
    return newExpiryLocal < currentExpiryLocal
  }, [currentExpiryLocal, newExpiryLocal, now])

  const currentExpiryDisplay = useMemo(
    () =>
      phone.effective_grant_expires_at
        ? formatGrantTime(phone.effective_grant_expires_at)
        : null,
    [phone.effective_grant_expires_at],
  )

  const newExpiryDisplay = useMemo(
    () => (newExpiryLocal ? formatLocalMinutePreview(newExpiryLocal) : null),
    [newExpiryLocal],
  )

  const sortedGrants = useMemo(
    () => grants
      ? [...grants].sort((a, b) => (b.created_at > a.created_at ? 1 : -1))
      : [],
    [grants],
  )

  // ─── handlers ──────────────────────────────────────────────────────────────

  const startEditDesc = () => {
    resetDesc({ description: phone.description ?? '' })
    setEditPhone(false)
    setConfirmDeletePhone(false)
    onClearPhoneErrors()
    setEditDesc(true)
  }

  const handleSaveDesc = handleSubmitDesc(async ({ description }) => {
    try {
      await onUpdateDescription(description.trim())
      setEditDesc(false)
    } catch {
      // updatePhoneError מוצג inline בטופס התיאור
    }
  })

  const startEditPhone = () => {
    resetPhone({ phone: phone.phone, confirmChange: false })
    setConfirmDeletePhone(false)
    setEditDesc(false)
    onClearPhoneErrors()
    setEditPhone(true)
  }

  const handleSavePhone = handleSubmitPhone(async ({ phone: newPhone }) => {
    const ok = await onUpdatePhone(newPhone.trim())
    if (ok) {
      setEditPhone(false)
      resetPhone({ phone: newPhone.trim(), confirmChange: false })
    }
  })

  const handleDeletePhoneClick = async () => {
    if (!confirmDeletePhone) {
      setConfirmDeletePhone(true)
      setEditDesc(false)
      setEditPhone(false)
      onClearPhoneErrors()
      return
    }
    const ok = await onDeletePhone()
    if (ok) setConfirmDeletePhone(false)
  }

  const handleDeactivateClick = async () => {
    if (!confirmDeactivate) {
      setConfirmDeactivate(true)
      setShowChangeExpiry(false)
      setShowEditScheduled(false)
      setConfirmCancelScheduled(false)
      return
    }
    setConfirmDeactivate(false)
    await onDeactivate()
  }

  const handleOpenEditScheduled = () => {
    setConfirmCancelScheduled(false)
    setShowChangeExpiry(false)
    setConfirmDeactivate(false)
    const expiresPrefill = phone.effective_grant_expires_at
      ? serverDatetimeToInputValue(phone.effective_grant_expires_at)
      : ''
    resetScheduled({
      validFrom: serverDatetimeToInputValue(phone.effective_grant_valid_from),
      expiryMode: phone.effective_grant_expires_at ? 'datetime' : 'duration',
      expiryPreset: 10,
      expiryCustom: '',
      expiryDatetime: expiresPrefill,
    })
    setShowEditScheduled(true)
  }

  const handleSubmitScheduledConfirm = handleSubmitScheduled(async () => {
    const nowFresh = instantToIsraelLocal(new Date())
    const validFrom = scheduledValidFrom.slice(0, 16)
    if (!validFrom || validFrom <= nowFresh) {
      setScheduledStartPastError(true)
      return
    }
    const minutes =
      scheduledExpiryPreset === -1 ? Number(scheduledExpiryCustom) || 10 : scheduledExpiryPreset
    const expiresAt = computeGrantDatetimeFromBase(
      validFrom,
      scheduledExpiryMode,
      minutes,
      scheduledExpiryDatetime,
    )
    if (!expiresAt || expiresAt <= validFrom) {
      setScheduledExpiryInvalidError(true)
      return
    }
    const grantId = phone.effective_grant_id
    if (!grantId) return
    const ok = await onUpdateScheduledGrant(grantId, {
      valid_from: validFrom,
      expires_at: expiresAt,
    })
    if (ok) {
      setShowEditScheduled(false)
      resetScheduled()
    }
  })

  const handleCancelScheduledClick = async () => {
    if (!confirmCancelScheduled) {
      setConfirmCancelScheduled(true)
      setShowEditScheduled(false)
      setShowChangeExpiry(false)
      setConfirmDeactivate(false)
      return
    }
    const ok = await onCancelScheduledGrant()
    if (ok) setConfirmCancelScheduled(false)
  }

  const handleOpenChangeExpiry = () => {
    let defaultDatetime = ''
    if (phone.effective_grant_expires_at) {
      defaultDatetime = serverDatetimeToInputValue(phone.effective_grant_expires_at)
    } else {
      const d = new Date(Date.now() + 60 * 60_000)
      d.setSeconds(0, 0)
      defaultDatetime = instantToIsraelLocal(d)
    }
    resetChangeExpiry({
      mode: 'datetime',
      presetMinutes: 10,
      customMinutes: '',
      datetime: defaultDatetime,
    })
    setShowEditScheduled(false)
    setConfirmCancelScheduled(false)
    setShowChangeExpiry(true)
  }

  const handleChangeExpiryConfirm = handleSubmitChangeExpiry(
    async ({ mode, presetMinutes, customMinutes, datetime }) => {
      const minutes = presetMinutes === -1 ? Number(customMinutes) || 10 : presetMinutes
      const newExpiresAt = computeGrantDatetimeFromBase('now', mode, minutes, datetime)
      if (!newExpiresAt) return
      // בדיקה חוזרת מול "עכשיו" טרי - תופס את המקרה שבו now התיישן בזמן שהפאנל היה פתוח
      if (newExpiresAt <= instantToIsraelLocal(new Date())) {
        setSubmitPastError(true)
        return
      }
      const activeGrantId = phone.effective_grant_id
      if (!activeGrantId) return
      const ok = await onExtendGrant(activeGrantId, newExpiresAt)
      if (ok) {
        setShowChangeExpiry(false)
        resetChangeExpiry()
      }
    },
  )

  // ─── render ────────────────────────────────────────────────────────────────

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={phone.phone}>
      <div className="flex flex-col gap-4">

        {/* header info — status + description */}
        <div className="flex flex-col gap-1.5">
          <StatusBadge config={badge} dotSize={8} />
          <div className="flex items-center gap-2">
            {editDesc ? (
              <form className="flex w-full flex-col gap-1" onSubmit={handleSaveDesc}>
                <div className="flex items-center gap-2">
                  <input
                    {...registerDesc('description')}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') {
                        setEditDesc(false)
                        onClearPhoneErrors()
                      }
                    }}
                    autoFocus
                    className={INPUT_CLASS}
                    placeholder="תיאור"
                  />
                  <button
                    type="submit"
                    disabled={isSavingPhone}
                    className="inline-flex shrink-0 items-center justify-center rounded-lg bg-(--color-primary) px-3 py-2 text-sm font-medium text-white transition hover:bg-(--color-primary-hover) disabled:opacity-60"
                  >
                    {isSavingPhone ? <Loader2 className="h-4 w-4 animate-spin" /> : 'שמור'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditDesc(false)
                      onClearPhoneErrors()
                    }}
                    disabled={isSavingPhone}
                    className="shrink-0 rounded-lg border border-(--color-border) px-3 py-2 text-sm text-(--color-text-secondary) transition hover:bg-(--color-primary-soft)"
                  >
                    ביטול
                  </button>
                </div>
                {formatPhoneError(updatePhoneError, 'description') && (
                  <p className="text-sm text-(--color-danger-text)">
                    {formatPhoneError(updatePhoneError, 'description')}
                  </p>
                )}
              </form>
            ) : (
              <>
                <span className="text-sm text-(--color-text-muted)">
                  {phone.description || <span className="italic">אין תיאור</span>}
                </span>
                <button
                  type="button"
                  onClick={startEditDesc}
                  className="rounded p-0.5 text-(--color-text-muted) transition hover:bg-(--color-primary-soft) hover:text-(--color-primary)"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
              </>
            )}
          </div>
        </div>

        {/* actions */}
        <div className="flex flex-col gap-2">
          {hasActionableGrant && effectiveStatus === 'future' && (
            <>
              <div className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-sm text-blue-700">
                {formatGrantStartFromServer(phone.effective_grant_valid_from)}
                {phone.effective_grant_expires_at && (
                  <> · {formatGrantExpiryFromServer(phone.effective_grant_expires_at)}</>
                )}
              </div>

              {!showEditScheduled && !confirmCancelScheduled && (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleCancelScheduledClick}
                    disabled={isCancelingScheduled}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-(--color-danger-border) bg-(--color-danger-bg) px-3 py-1.5 text-sm font-medium text-(--color-danger-text) transition hover:opacity-90 disabled:opacity-60"
                  >
                    בטל הרשאה מתוזמנת
                  </button>
                  <button
                    type="button"
                    onClick={handleOpenEditScheduled}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-(--color-primary)/40 bg-(--color-primary-soft) px-3 py-1.5 text-sm font-medium text-(--color-primary) transition hover:opacity-90"
                  >
                    שנה תזמון
                  </button>
                </div>
              )}

              {confirmCancelScheduled && (
                <div className="flex flex-col gap-2 rounded-lg border border-(--color-danger-border) bg-(--color-danger-bg) p-3">
                  <p className="text-sm font-medium text-(--color-danger-text)">
                    לבטל את ההרשאה המתוזמנת? לא ניתן לשחזר.
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={handleCancelScheduledClick}
                      disabled={isCancelingScheduled}
                      className="inline-flex items-center justify-center rounded-lg bg-(--color-danger) px-3 py-1.5 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-60"
                    >
                      {isCancelingScheduled ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        'אשר ביטול'
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmCancelScheduled(false)}
                      disabled={isCancelingScheduled}
                      className="rounded-lg border border-(--color-border) px-3 py-1.5 text-sm text-(--color-text-secondary) transition hover:bg-(--color-primary-soft)"
                    >
                      ביטול
                    </button>
                  </div>
                </div>
              )}

              {showEditScheduled && (
                <form
                  className="flex flex-col gap-3 rounded-lg border border-(--color-primary)/30 bg-(--color-primary-soft) p-3"
                  onSubmit={handleSubmitScheduledConfirm}
                >
                  <p className="text-sm font-medium text-(--color-primary)">שינוי תזמון</p>

                  <div className="flex flex-col gap-1">
                    <span className="text-sm text-(--color-text-secondary)">שעת התחלה</span>
                    <input
                      type="datetime-local"
                      min={now}
                      {...registerScheduled('validFrom')}
                      className={INPUT_CLASS}
                    />
                  </div>

                  <Controller
                    control={controlScheduled}
                    name="expiryMode"
                    render={({ field }) => (
                      <div className="flex gap-1.5">
                        {(['duration', 'datetime'] as const).map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => field.onChange(m)}
                            className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                              field.value === m
                                ? 'bg-(--color-primary) text-white shadow-sm'
                                : 'border border-(--color-border) bg-(--color-bg-surface) text-(--color-text-secondary) hover:bg-(--color-primary-soft)'
                            }`}
                          >
                            {m === 'duration' ? GRANT_DURATION_MODE_LABEL : GRANT_EXPIRY_DATETIME_MODE_LABEL}
                          </button>
                        ))}
                      </div>
                    )}
                  />

                  {scheduledExpiryMode === 'duration' && (
                    <Controller
                      control={controlScheduled}
                      name="expiryPreset"
                      render={({ field }) => (
                        <div className="flex flex-col gap-2">
                          <div className="flex flex-wrap gap-1.5">
                            {DURATION_PRESETS.map((preset) => (
                              <button
                                key={preset.minutes}
                                type="button"
                                onClick={() => field.onChange(preset.minutes)}
                                className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                                  field.value === preset.minutes
                                    ? 'bg-(--color-primary) text-white shadow-sm'
                                    : 'border border-(--color-border) bg-(--color-bg-surface) text-(--color-text-secondary) hover:bg-(--color-primary-soft)'
                                }`}
                              >
                                {preset.label}
                              </button>
                            ))}
                            <button
                              type="button"
                              onClick={() => field.onChange(-1)}
                              className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                                field.value === -1
                                  ? 'bg-(--color-primary) text-white shadow-sm'
                                  : 'border border-(--color-border) bg-(--color-bg-surface) text-(--color-text-secondary) hover:bg-(--color-primary-soft)'
                              }`}
                            >
                              מותאם
                            </button>
                          </div>
                          {field.value === -1 && (
                            <input
                              type="number"
                              min={1}
                              {...registerScheduled('expiryCustom')}
                              placeholder="מספר דקות"
                              className={INPUT_CLASS}
                            />
                          )}
                        </div>
                      )}
                    />
                  )}

                  {scheduledExpiryMode === 'datetime' && (
                    <input
                      type="datetime-local"
                      min={validFromLocal || now}
                      {...registerScheduled('expiryDatetime')}
                      className={INPUT_CLASS}
                    />
                  )}

                  {validFromLocal && (
                    <div className="flex flex-col gap-0.5 rounded-md bg-(--color-bg-surface) px-2.5 py-1.5 text-sm">
                      <span className="text-(--color-text-muted)">
                        {formatGrantStartFromInput(validFromLocal)}
                      </span>
                      {scheduledExpiryLocal && (
                        <span className="font-medium text-(--color-text-primary)">
                          {formatGrantExpiryFromInput(scheduledExpiryLocal)}
                        </span>
                      )}
                    </div>
                  )}

                  {isScheduledStartInvalid || scheduledStartPastError ? (
                    <p className="rounded-md bg-(--color-danger-bg) px-2.5 py-1.5 text-sm text-(--color-danger-text)">
                      שעת ההתחלה חייבת להיות בעתיד.
                    </p>
                  ) : isScheduledExpiryInvalid || scheduledExpiryInvalidError ? (
                    <p className="rounded-md bg-(--color-danger-bg) px-2.5 py-1.5 text-sm text-(--color-danger-text)">
                      שעת הסיום חייבת להיות אחרי שעת ההתחלה.
                    </p>
                  ) : null}

                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={
                        isUpdatingScheduled
                        || isScheduledStartInvalid
                        || isScheduledExpiryInvalid
                      }
                      className="inline-flex items-center justify-center rounded-lg bg-(--color-primary) px-4 py-1.5 text-sm font-medium text-white transition hover:bg-(--color-primary-hover) disabled:opacity-60"
                    >
                      {isUpdatingScheduled ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        'שמור'
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowEditScheduled(false)
                        resetScheduled()
                      }}
                      disabled={isUpdatingScheduled}
                      className="rounded-lg border border-(--color-border) px-4 py-1.5 text-sm text-(--color-text-secondary) transition hover:bg-(--color-primary-soft)"
                    >
                      ביטול
                    </button>
                  </div>
                </form>
              )}
            </>
          )}

          {hasActionableGrant &&
            (effectiveStatus === 'active' || effectiveStatus === 'ending') &&
            !confirmDeactivate &&
            !showChangeExpiry && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleDeactivateClick}
                disabled={isDeactivating}
                className="inline-flex items-center gap-1.5 rounded-lg border border-(--color-danger-border) bg-(--color-danger-bg) px-3 py-1.5 text-sm font-medium text-(--color-danger-text) transition hover:opacity-90 disabled:opacity-60"
              >
                נתק כעת
              </button>
              <button
                type="button"
                onClick={handleOpenChangeExpiry}
                className="inline-flex items-center gap-1.5 rounded-lg border border-(--color-primary)/40 bg-(--color-primary-soft) px-3 py-1.5 text-sm font-medium text-(--color-primary) transition hover:opacity-90"
              >
                {isActivePermanent ? 'הגדר שעת סיום' : 'שנה שעת סיום'}
              </button>
            </div>
            )}

          {/* confirm deactivate */}
          {confirmDeactivate && (
            <div className="flex flex-col gap-2 rounded-lg border border-(--color-danger-border) bg-(--color-danger-bg) p-3">
              <p className="text-sm font-medium text-(--color-danger-text)">לנתק את ההרשאה הפעילה כעת?</p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleDeactivateClick}
                  disabled={isDeactivating}
                  className="inline-flex items-center justify-center rounded-lg bg-(--color-danger) px-3 py-1.5 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-60"
                >
                  {isDeactivating ? <Loader2 className="h-4 w-4 animate-spin" /> : 'אשר ניתוק'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeactivate(false)}
                  disabled={isDeactivating}
                  className="rounded-lg border border-(--color-border) px-3 py-1.5 text-sm text-(--color-text-secondary) transition hover:bg-(--color-primary-soft)"
                >
                  ביטול
                </button>
              </div>
            </div>
          )}

          {/* change expiry panel */}
          {showChangeExpiry && (
            <form
              className="flex flex-col gap-3 rounded-lg border border-(--color-primary)/30 bg-(--color-primary-soft) p-3"
              onSubmit={handleChangeExpiryConfirm}
            >
              <p className="text-sm font-medium text-(--color-primary)">שינוי שעת סיום</p>

              {/* mode tabs */}
              <Controller
                control={controlChangeExpiry}
                name="mode"
                render={({ field }) => (
                  <div className="flex gap-1.5">
                    {(['duration', 'datetime'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => field.onChange(m)}
                        className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                          field.value === m
                            ? 'bg-(--color-primary) text-white shadow-sm'
                            : 'border border-(--color-border) bg-(--color-bg-surface) text-(--color-text-secondary) hover:bg-(--color-primary-soft)'
                        }`}
                      >
                        {m === 'duration' ? GRANT_DURATION_MODE_LABEL : GRANT_EXPIRY_DATETIME_MODE_LABEL}
                      </button>
                    ))}
                  </div>
                )}
              />

              {/* duration mode */}
              {changeExpiryMode === 'duration' && (
                <Controller
                  control={controlChangeExpiry}
                  name="presetMinutes"
                  render={({ field }) => (
                    <div className="flex flex-col gap-2">
                      <div className="flex flex-wrap gap-1.5">
                        {DURATION_PRESETS.map((preset) => (
                          <button
                            key={preset.minutes}
                            type="button"
                            onClick={() => field.onChange(preset.minutes)}
                            className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                              field.value === preset.minutes
                                ? 'bg-(--color-primary) text-white shadow-sm'
                                : 'border border-(--color-border) bg-(--color-bg-surface) text-(--color-text-secondary) hover:bg-(--color-primary-soft)'
                            }`}
                          >
                            {preset.label}
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => field.onChange(-1)}
                          className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                            field.value === -1
                              ? 'bg-(--color-primary) text-white shadow-sm'
                              : 'border border-(--color-border) bg-(--color-bg-surface) text-(--color-text-secondary) hover:bg-(--color-primary-soft)'
                          }`}
                        >
                          מותאם
                        </button>
                      </div>
                      {field.value === -1 && (
                        <input
                          type="number"
                          min={1}
                          {...registerChangeExpiry('customMinutes')}
                          placeholder="מספר דקות"
                          className={INPUT_CLASS}
                        />
                      )}
                    </div>
                  )}
                />
              )}

              {/* datetime mode */}
              {changeExpiryMode === 'datetime' && (
                <input
                  type="datetime-local"
                  min={now}
                  {...registerChangeExpiry('datetime')}
                  className={INPUT_CLASS}
                />
              )}

              {newExpiryDisplay && (
                <div className="flex flex-col gap-0.5 rounded-md bg-(--color-bg-surface) px-2.5 py-1.5 text-sm">
                  <span className="text-(--color-text-muted)">
                    סיום נוכחי: {currentExpiryDisplay ?? 'ללא הגבלה'}
                  </span>
                  <span className="font-medium text-(--color-text-primary)">
                    סיום חדש: {newExpiryDisplay}
                  </span>
                </div>
              )}

              {(isExpiryInPast || submitPastError) ? (
                <p className="rounded-md bg-(--color-danger-bg) px-2.5 py-1.5 text-sm text-(--color-danger-text)">
                  שעת הסיום חייבת להיות בעתיד. לסיום מיידי השתמש ב"נתק כעת".
                </p>
              ) : isShorteningExpiry ? (
                <p className="rounded-md bg-(--color-warning-bg) px-2.5 py-1.5 text-sm text-(--color-warning-text)">
                  שעת הסיום החדשה מוקדמת מהנוכחית
                </p>
              ) : null}

              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={
                    isExtending
                    || isExpiryInPast
                    || (changeExpiryMode === 'datetime' && !changeExpiryDatetime)
                    || (changeExpiryMode === 'duration' && !newExpiryLocal)
                  }
                  className="inline-flex items-center justify-center rounded-lg bg-(--color-primary) px-4 py-1.5 text-sm font-medium text-white transition hover:bg-(--color-primary-hover) disabled:opacity-60"
                >
                  {isExtending ? <Loader2 className="h-4 w-4 animate-spin" /> : 'שמור'}
                </button>
                <button
                  type="button"
                  onClick={() => { setShowChangeExpiry(false); resetChangeExpiry() }}
                  disabled={isExtending}
                  className="rounded-lg border border-(--color-border) px-4 py-1.5 text-sm text-(--color-text-secondary) transition hover:bg-(--color-primary-soft)"
                >
                  ביטול
                </button>
              </div>
            </form>
          )}

          {!hasActionableGrant && (
            <button
              type="button"
              onClick={onAddGrant}
              className="inline-flex w-fit items-center justify-center rounded-lg bg-(--color-primary) px-3 py-1.5 text-sm font-medium text-white transition hover:bg-(--color-primary-hover)"
            >
              הוסף הרשאה חדשה
            </button>
          )}
        </div>

        {(deactivateError
          || extendError
          || cancelScheduledError
          || updateScheduledError) && (
          <div className="rounded-md bg-(--color-danger-bg) px-2.5 py-2 text-sm text-(--color-danger-text)">
            {(() => {
              const err =
                deactivateError
                ?? extendError
                ?? cancelScheduledError
                ?? updateScheduledError
              if (!err) return null
              return err.fields?.valid_from ?? err.fields?.expires_at ?? err.message
            })()}
          </div>
        )}

        {/* grants history */}
        <div className="flex flex-col gap-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-(--color-text-muted)">
            היסטוריית הרשאות
          </p>

          {grantsLoading && (
            <div className="flex items-center justify-center gap-2 py-6 text-sm text-(--color-text-muted)">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>טוען...</span>
            </div>
          )}

          {grantsError && (
            <p className="py-4 text-center text-sm text-(--color-danger-text)">שגיאה בטעינת ההיסטוריה</p>
          )}

          {!grantsLoading && !grantsError && sortedGrants.length === 0 && (
            <p className="py-4 text-center text-sm text-(--color-text-muted)">אין היסטוריה</p>
          )}

          <div className="flex max-h-52 flex-col gap-1.5 overflow-y-auto pr-1">
            {sortedGrants.map((grant) => {
              const createdBy =
                formatFullName({
                  first_name: grant.created_by_first_name,
                  last_name: grant.created_by_last_name,
                }) || null

              return (
                <div
                  key={grant.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-(--color-border) bg-(--color-bg-surface) px-3 py-2"
                >
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <span className="text-xs text-(--color-text-primary)">
                      {formatGrantTime(grant.valid_from)}
                      <span className="mx-1.5 text-(--color-text-muted)">עד</span>
                      {grant.expires_at ? formatGrantTime(grant.expires_at) : 'ללא הגבלה'}
                    </span>
                    {createdBy && (
                      <span className="text-xs text-(--color-text-muted)">נוסף ע״י {createdBy}</span>
                    )}
                  </div>
                  <StatusBadge config={getGrantBadge(grant, now)} dotSize={6} />
                </div>
              )
            })}
          </div>
        </div>

        {/* phone management (Slice 5) */}
        <div className="flex flex-col gap-2 border-t border-(--color-border) pt-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-(--color-text-muted)">
            ניהול מספר
          </p>

          {usageLoading && (
            <div className="flex items-center gap-2 text-sm text-(--color-text-muted)">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>בודק שימוש בנוכחות...</span>
            </div>
          )}

          {!usageLoading && usageError && (
            <div className="rounded-lg border border-(--color-danger-border) bg-(--color-danger-bg) px-3 py-2 text-sm text-(--color-danger-text)">
              לא ניתן לבדוק כעת אם המספר שימש לדיווחים. נסה לפתוח שוב מאוחר יותר.
            </div>
          )}

          {!usageLoading && hasUsage && (
            <div className="rounded-lg border border-(--color-primary)/30 bg-(--color-primary-soft) px-3 py-2 text-sm text-(--color-text-secondary)">
              מספר זה שימש לדיווחי נוכחות, ולכן ניתן לעדכן רק את התיאור.
            </div>
          )}

          {!usageLoading && !hasUsage && !usageError && (
            <>
              {!editPhone && !confirmDeletePhone && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium text-(--color-text-primary)">{phone.phone}</span>
                  <button
                    type="button"
                    onClick={startEditPhone}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-(--color-primary)/40 bg-(--color-primary-soft) px-3 py-1.5 text-sm font-medium text-(--color-primary) transition hover:opacity-90"
                  >
                    ערוך מספר
                  </button>
                  <button
                    type="button"
                    onClick={handleDeletePhoneClick}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-(--color-danger-border) bg-(--color-danger-bg) px-3 py-1.5 text-sm font-medium text-(--color-danger-text) transition hover:opacity-90"
                  >
                    מחק מספר
                  </button>
                </div>
              )}

              {editPhone && (
                <form
                  className="flex flex-col gap-3 rounded-lg border border-(--color-primary)/30 bg-(--color-primary-soft) p-3"
                  onSubmit={handleSavePhone}
                >
                  <p className="text-sm font-medium text-(--color-primary)">עריכת מספר</p>
                  <input
                    {...registerPhone('phone', {
                      required: 'שדה חובה',
                      validate: (v) => PHONE_PATTERN.test(v.trim()) || 'מספר טלפון לא תקין',
                    })}
                    className={INPUT_CLASS}
                    placeholder="מספר טלפון"
                    autoFocus
                  />
                  {phoneFormErrors.phone && (
                    <p className="text-sm text-(--color-danger-text)">{phoneFormErrors.phone.message}</p>
                  )}
                  <label className="flex cursor-pointer items-center gap-2 text-sm text-(--color-text-secondary)">
                    <input
                      type="checkbox"
                      {...registerPhone('confirmChange', { required: true })}
                      className="rounded border-(--color-border)"
                    />
                    אני מאשר שינוי המספר
                  </label>
                  {phoneFormErrors.confirmChange && (
                    <p className="text-sm text-(--color-danger-text)">יש לאשר את שינוי המספר לפני שמירה</p>
                  )}
                  {formatPhoneError(updatePhoneError) && (
                    <p className="rounded-md bg-(--color-danger-bg) px-2.5 py-1.5 text-sm text-(--color-danger-text)">
                      {formatPhoneError(updatePhoneError)}
                    </p>
                  )}
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={isSavingPhone || !phoneConfirmChecked}
                      className="inline-flex items-center justify-center rounded-lg bg-(--color-primary) px-4 py-1.5 text-sm font-medium text-white transition hover:bg-(--color-primary-hover) disabled:opacity-60"
                    >
                      {isSavingPhone ? <Loader2 className="h-4 w-4 animate-spin" /> : 'שמור'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditPhone(false)
                        resetPhone({ phone: phone.phone, confirmChange: false })
                        onClearPhoneErrors()
                      }}
                      disabled={isSavingPhone}
                      className="rounded-lg border border-(--color-border) px-4 py-1.5 text-sm text-(--color-text-secondary) transition hover:bg-(--color-primary-soft)"
                    >
                      ביטול
                    </button>
                  </div>
                </form>
              )}

              {confirmDeletePhone && (
                <div className="flex flex-col gap-2 rounded-lg border border-(--color-danger-border) bg-(--color-danger-bg) p-3">
                  <p className="text-sm font-medium text-(--color-danger-text)">
                    למחוק את המספר לצמיתות? פעולה זו בלתי הפיכה ותמחק גם את היסטוריית ההרשאות.
                  </p>
                  {deletePhoneError && (
                    <p className="text-sm text-(--color-danger-text)">
                      {formatPhoneError(deletePhoneError)}
                    </p>
                  )}
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={handleDeletePhoneClick}
                      disabled={isDeletingPhone}
                      className="inline-flex items-center justify-center rounded-lg bg-(--color-danger) px-3 py-1.5 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-60"
                    >
                      {isDeletingPhone ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        'אשר מחיקה'
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmDeletePhone(false)
                        onClearPhoneErrors()
                      }}
                      disabled={isDeletingPhone}
                      className="rounded-lg border border-(--color-border) px-3 py-1.5 text-sm text-(--color-text-secondary) transition hover:bg-(--color-primary-soft)"
                    >
                      ביטול
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* close */}
        <div className="flex justify-end border-t border-(--color-border) pt-3">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center rounded-lg border border-(--color-border) bg-(--color-bg-surface) px-4 py-2 text-sm font-medium text-(--color-text-secondary) transition hover:bg-(--color-primary-soft)"
          >
            סגור
          </button>
        </div>
      </div>
    </Modal>
  )
}
