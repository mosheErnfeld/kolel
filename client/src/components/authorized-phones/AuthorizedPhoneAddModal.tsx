import { useState, useEffect, useMemo } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { Modal } from '../ui/Modal'
import { FormField } from '../ui/FormField'
import { SearchableSelect } from '../ui/SearchableSelect'
import { useIsraelNowTick } from '../../hooks/useIsraelNowTick'
import {
  DURATION_PRESETS,
  getPhoneStatusLabel,
  getPhoneGrantStatus,
  instantToIsraelLocal,
  computeGrantDatetimeFromBase,
  formatGrantStartFromInput,
  formatGrantExpiryFromInput,
  GRANT_DURATION_MODE_LABEL,
  GRANT_START_DATETIME_MODE_LABEL,
  GRANT_EXPIRY_DATETIME_MODE_LABEL,
} from '../../utils/grantUtils'
import type { AuthorizedPhone, AddPhonePayload } from '../../types/authorizedPhone.type'
import type { ApiError } from '../../api/apiError'

// ─── types ───────────────────────────────────────────────────────────────────

type Tab = 'permanent' | 'temporary'
type StartMode = 'immediate' | 'later'
type TimeMode = 'duration' | 'datetime'

type PhoneSelection =
  | { kind: 'existing'; phone: AuthorizedPhone }
  | { kind: 'new'; phoneNumber: string }
  | null

type AddFormValues = {
  description: string
  start_mode: TimeMode
  start_duration_minutes: number
  start_custom_minutes: string
  valid_from_input: string
  expiry_mode: TimeMode
  duration_minutes: number
  custom_minutes: string
  expires_at_input: string
}

type AuthorizedPhoneAddModalProps = {
  isOpen: boolean
  onClose: () => void
  onSubmit: (payload: AddPhonePayload) => Promise<void> | void
  isSubmitting?: boolean
  error?: ApiError | null
  allPhones?: AuthorizedPhone[]
  preselectedPhone?: AuthorizedPhone
  defaultTab?: Tab
}

// ─── constants ────────────────────────────────────────────────────────────────

const DEFAULT_DURATION = 10

const inputClassName =
  'rounded-lg border border-(--color-border) bg-(--color-bg-surface) px-3 py-2.5 text-sm text-(--color-text-primary) outline-none transition focus:border-(--color-primary) focus:ring-2 focus:ring-(--color-primary-soft)'

const defaultFormValues: AddFormValues = {
  description: '',
  start_mode: 'duration',
  start_duration_minutes: DEFAULT_DURATION,
  start_custom_minutes: '',
  valid_from_input: '',
  expiry_mode: 'duration',
  duration_minutes: DEFAULT_DURATION,
  custom_minutes: '',
  expires_at_input: '',
}

// ─── helpers ─────────────────────────────────────────────────────────────────

function resolveMinutes(preset: number, custom: string): number {
  return preset === -1 ? Number(custom) || DEFAULT_DURATION : preset
}

function computeValidFrom(values: AddFormValues, base: 'now' | string): string {
  const minutes = resolveMinutes(values.start_duration_minutes, values.start_custom_minutes)
  return computeGrantDatetimeFromBase(base, values.start_mode, minutes, values.valid_from_input)
}

function computeExpiresAt(values: AddFormValues, base: 'now' | string): string {
  const minutes = resolveMinutes(values.duration_minutes, values.custom_minutes)
  return computeGrantDatetimeFromBase(base, values.expiry_mode, minutes, values.expires_at_input)
}

// ─── component ────────────────────────────────────────────────────────────────

export function AuthorizedPhoneAddModal({
  isOpen,
  onClose,
  onSubmit,
  isSubmitting = false,
  error = null,
  allPhones = [],
  preselectedPhone,
  defaultTab = 'permanent',
}: AuthorizedPhoneAddModalProps) {
  const [tab, setTab] = useState<Tab>(defaultTab)
  const [startMode, setStartMode] = useState<StartMode>('immediate')
  const [phoneSelection, setPhoneSelection] = useState<PhoneSelection>(
    preselectedPhone ? { kind: 'existing', phone: preselectedPhone } : null,
  )
  const [submitPastStartError, setSubmitPastStartError] = useState(false)
  const [submitPastExpiryError, setSubmitPastExpiryError] = useState(false)

  const {
    register,
    handleSubmit,
    control,
    watch,
    reset,
    formState: { errors },
  } = useForm<AddFormValues>({ defaultValues: defaultFormValues })

  const values = watch()

  useEffect(() => {
    if (!isOpen) return
    setTab(defaultTab)
    setStartMode('immediate')
    setSubmitPastStartError(false)
    setSubmitPastExpiryError(false)
    setPhoneSelection(preselectedPhone ? { kind: 'existing', phone: preselectedPhone } : null)
    reset(defaultFormValues)
  }, [isOpen, preselectedPhone, defaultTab, reset])

  useEffect(() => {
    setSubmitPastStartError(false)
    setSubmitPastExpiryError(false)
  }, [
    startMode,
    values.start_mode,
    values.valid_from_input,
    values.start_duration_minutes,
    values.start_custom_minutes,
    values.expiry_mode,
    values.expires_at_input,
    values.duration_minutes,
    values.custom_minutes,
  ])

  const now = useIsraelNowTick()

  const isExistingOpenGrant =
    phoneSelection?.kind === 'existing' &&
    !!phoneSelection.phone.effective_grant_id &&
    getPhoneGrantStatus(phoneSelection.phone, now) !== 'ended'

  const validFromLocal = useMemo(() => {
    if (tab !== 'temporary' || startMode !== 'later') return ''
    return computeValidFrom(values, now)
  }, [tab, startMode, values, now])

  const expiresMin = tab === 'temporary' && startMode === 'later' && validFromLocal
    ? validFromLocal
    : now

  const expiresLocal = useMemo(() => {
    if (tab !== 'temporary') return ''
    const base = startMode === 'later' && validFromLocal ? validFromLocal : now
    return computeExpiresAt(values, base)
  }, [tab, startMode, validFromLocal, values, now])

  const isStartInPast =
    startMode === 'later' && !!validFromLocal && validFromLocal <= now

  const isExpiryBeforeStart =
    tab === 'temporary' &&
    !!expiresLocal &&
    (startMode === 'later'
      ? !!validFromLocal && expiresLocal <= validFromLocal
      : expiresLocal <= now)

  const startPreview =
    startMode === 'later' && validFromLocal ? formatGrantStartFromInput(validFromLocal) : ''

  const expiryPreview =
    tab === 'temporary' && expiresLocal ? formatGrantExpiryFromInput(expiresLocal) : ''

  const handleFormSubmit = (formValues: AddFormValues) => {
    if (!phoneSelection) return

    const nowFresh = instantToIsraelLocal(new Date())
    let valid_from: string | undefined

    if (tab === 'temporary' && startMode === 'later') {
      const vf = computeValidFrom(formValues, 'now')
      if (!vf || vf <= nowFresh) {
        setSubmitPastStartError(true)
        return
      }
      valid_from = vf
    }

    const expires_at =
      tab === 'permanent'
        ? null
        : (() => {
            const base = valid_from ?? 'now'
            const exp = computeExpiresAt(formValues, base)
            if (!exp) return ''
            if (valid_from) {
              if (exp <= valid_from) return ''
            } else if (exp <= nowFresh) {
              return ''
            }
            return exp
          })()

    if (tab === 'temporary') {
      if (!expires_at) {
        setSubmitPastExpiryError(true)
        return
      }
      if (valid_from && expires_at <= valid_from) {
        setSubmitPastExpiryError(true)
        return
      }
      if (!valid_from && expires_at <= nowFresh) {
        setSubmitPastExpiryError(true)
        return
      }
    }

    const payloadBase = {
      expires_at: tab === 'permanent' ? null : expires_at,
      ...(valid_from ? { valid_from } : {}),
    }

    if (phoneSelection.kind === 'existing') {
      return onSubmit({ existingPhoneId: phoneSelection.phone.id, ...payloadBase })
    }
    return onSubmit({
      newPhone: phoneSelection.phoneNumber,
      description: formValues.description.trim() || undefined,
      ...payloadBase,
    })
  }

  const tabBtnClass = (active: boolean) =>
    `rounded-md px-4 py-2 font-medium transition ${
      active
        ? 'bg-(--color-primary) text-white'
        : 'border border-(--color-border) bg-(--color-bg-surface) text-(--color-text-secondary) hover:bg-(--color-primary-soft)'
    }`

  const subTabBtnClass = (active: boolean) =>
    `rounded-md px-3 py-1.5 font-medium transition ${
      active
        ? 'bg-(--color-primary) text-white'
        : 'border border-(--color-border) bg-(--color-bg-surface) text-(--color-text-secondary) hover:bg-(--color-primary-soft)'
    }`

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="הוספת מספר טלפון">
      <form className="flex flex-col gap-4" onSubmit={handleSubmit(handleFormSubmit)}>
        <div className="flex gap-2 text-sm">
          {(['permanent', 'temporary'] as const).map((t) => (
            <button key={t} type="button" onClick={() => setTab(t)} className={tabBtnClass(tab === t)}>
              {t === 'permanent' ? 'קבוע' : 'זמני'}
            </button>
          ))}
        </div>

        <FormField label="מספר טלפון" required>
          {preselectedPhone ? (
            <div className="flex items-center gap-2 rounded-lg border border-(--color-primary)/30 bg-(--color-primary-soft) px-3 py-2.5 text-sm font-medium text-(--color-text-primary)">
              {preselectedPhone.phone}
              {preselectedPhone.description && (
                <span className="text-(--color-text-muted)">— {preselectedPhone.description}</span>
              )}
            </div>
          ) : phoneSelection?.kind === 'new' ? (
            <div className="flex items-center justify-between rounded-md bg-(--color-primary-soft) px-3 py-2.5 text-sm">
              <span>
                מספר חדש: <span className="font-medium">{phoneSelection.phoneNumber}</span>
              </span>
              <button
                type="button"
                onClick={() => setPhoneSelection(null)}
                className="text-xs text-(--color-text-muted) underline hover:text-(--color-text-primary)"
              >
                שנה
              </button>
            </div>
          ) : (
            <div className="min-h-[200px]">
              <SearchableSelect<AuthorizedPhone>
                items={allPhones}
                value={phoneSelection?.kind === 'existing' ? phoneSelection.phone : null}
                onChange={(phone) =>
                  setPhoneSelection(phone ? { kind: 'existing', phone } : null)
                }
                onCreateOption={(typed) => setPhoneSelection({ kind: 'new', phoneNumber: typed })}
                getItemId={(p) => p.id}
                getItemLabel={(p) => p.phone}
                renderItem={(p) => (
                  <div className="flex w-full items-center justify-between gap-3">
                    <span className="font-medium">{p.phone}</span>
                    <div className="flex shrink-0 items-center gap-2">
                      {p.description && (
                        <span className="text-xs text-(--color-text-muted)">{p.description}</span>
                      )}
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                          p.effective_grant_id && getPhoneGrantStatus(p, now) !== 'ended'
                            ? 'bg-green-100 text-green-700'
                            : 'bg-(--color-border) text-(--color-text-muted)'
                        }`}
                      >
                        {getPhoneStatusLabel(p, now)}
                      </span>
                    </div>
                  </div>
                )}
                filterFn={(p, q) =>
                  p.phone.includes(q) || (p.description?.toLowerCase().includes(q) ?? false)
                }
                placeholder="חיפוש או הקלדת מספר חדש..."
                noResultsMessage="לא נמצא — הקלד מספר להוספה"
                creatable
                inline
              />
            </div>
          )}
        </FormField>

        {phoneSelection?.kind === 'new' && (
          <FormField label="תיאור">
            <input
              className={inputClassName}
              placeholder="תיאור קצר (אופציונלי)"
              {...register('description')}
            />
          </FormField>
        )}

        {isExistingOpenGrant && (
          <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-800">
            למספר זה קיים חלון הרשאה שלא הסתיים (פעיל או מתוזמן). יש לסגור אותו לפני הוספת חדש.
          </div>
        )}

        {tab === 'temporary' && (
          <>
            <div className="flex flex-col gap-2">
              <p className="text-sm font-medium text-(--color-text-secondary)">מתי להתחיל</p>
              <div className="flex gap-2 text-sm">
                <button
                  type="button"
                  onClick={() => setStartMode('immediate')}
                  className={subTabBtnClass(startMode === 'immediate')}
                >
                  מיד
                </button>
                <button
                  type="button"
                  onClick={() => setStartMode('later')}
                  className={subTabBtnClass(startMode === 'later')}
                >
                  מאוחר יותר
                </button>
              </div>
            </div>

            {startMode === 'later' && (
              <Controller
                control={control}
                name="start_mode"
                render={({ field: modeField }) => (
                  <div className="flex flex-col gap-3 rounded-lg border border-(--color-border) bg-(--color-bg-surface) p-3">
                    <p className="text-sm font-medium text-(--color-text-secondary)">שעת התחלה</p>
                    <div className="flex gap-2 text-sm">
                      {(['duration', 'datetime'] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => modeField.onChange(m)}
                          className={subTabBtnClass(modeField.value === m)}
                        >
                          {m === 'duration' ? GRANT_DURATION_MODE_LABEL : GRANT_START_DATETIME_MODE_LABEL}
                        </button>
                      ))}
                    </div>

                    {modeField.value === 'duration' && (
                      <Controller
                        control={control}
                        name="start_duration_minutes"
                        render={({ field: durField }) => (
                          <div className="flex flex-wrap gap-2">
                            {DURATION_PRESETS.map((preset) => (
                              <button
                                key={preset.minutes}
                                type="button"
                                onClick={() => durField.onChange(preset.minutes)}
                                className={subTabBtnClass(durField.value === preset.minutes)}
                              >
                                {preset.label}
                              </button>
                            ))}
                            <button
                              type="button"
                              onClick={() => durField.onChange(-1)}
                              className={subTabBtnClass(durField.value === -1)}
                            >
                              מותאם
                            </button>
                          </div>
                        )}
                      />
                    )}

                    {modeField.value === 'duration' && values.start_duration_minutes === -1 && (
                      <FormField label="דקות עד התחלה" error={errors.start_custom_minutes}>
                        <input
                          type="number"
                          min={1}
                          className={inputClassName}
                          placeholder="הזן מספר דקות"
                          {...register('start_custom_minutes', {
                            required: 'יש להזין מספר דקות',
                            min: { value: 1, message: 'מינימום דקה אחת' },
                          })}
                        />
                      </FormField>
                    )}

                    {modeField.value === 'datetime' && (
                      <FormField label="תאריך ושעת התחלה" error={errors.valid_from_input} required>
                        <input
                          type="datetime-local"
                          min={now}
                          className={inputClassName}
                          {...register('valid_from_input', {
                            required: 'יש לבחור תאריך ושעה',
                            validate: (v) =>
                              !v || v.slice(0, 16) > now || 'התאריך חייב להיות בעתיד',
                          })}
                        />
                      </FormField>
                    )}

                    {startPreview && (
                      <p className="text-sm font-medium text-(--color-primary)">{startPreview}</p>
                    )}

                    {(isStartInPast || submitPastStartError) && (
                      <p className="rounded-md bg-(--color-danger-bg) px-2.5 py-1.5 text-sm text-(--color-danger-text)">
                        שעת ההתחלה חייבת להיות בעתיד.
                      </p>
                    )}
                  </div>
                )}
              />
            )}

            <Controller
              control={control}
              name="expiry_mode"
              render={({ field: modeField }) => (
                <div className="flex flex-col gap-3">
                  <p className="text-sm font-medium text-(--color-text-secondary)">משך ההרשאה</p>
                  <div className="flex gap-2 text-sm">
                    {(['duration', 'datetime'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => modeField.onChange(m)}
                        className={subTabBtnClass(modeField.value === m)}
                      >
                        {m === 'duration' ? GRANT_DURATION_MODE_LABEL : GRANT_EXPIRY_DATETIME_MODE_LABEL}
                      </button>
                    ))}
                  </div>

                  {modeField.value === 'duration' && (
                    <Controller
                      control={control}
                      name="duration_minutes"
                      render={({ field: durField }) => (
                        <div className="flex flex-wrap gap-2">
                          {DURATION_PRESETS.map((preset) => (
                            <button
                              key={preset.minutes}
                              type="button"
                              onClick={() => durField.onChange(preset.minutes)}
                              className={subTabBtnClass(durField.value === preset.minutes)}
                            >
                              {preset.label}
                            </button>
                          ))}
                          <button
                            type="button"
                            onClick={() => durField.onChange(-1)}
                            className={subTabBtnClass(durField.value === -1)}
                          >
                            מותאם
                          </button>
                        </div>
                      )}
                    />
                  )}

                  {modeField.value === 'duration' && values.duration_minutes === -1 && (
                    <FormField label="דקות" error={errors.custom_minutes}>
                      <input
                        type="number"
                        min={1}
                        className={inputClassName}
                        placeholder="הזן מספר דקות"
                        {...register('custom_minutes', {
                          required: 'יש להזין מספר דקות',
                          min: { value: 1, message: 'מינימום דקה אחת' },
                        })}
                      />
                    </FormField>
                  )}

                  {modeField.value === 'datetime' && (
                    <FormField label={GRANT_EXPIRY_DATETIME_MODE_LABEL} error={errors.expires_at_input} required>
                      <input
                        type="datetime-local"
                        min={expiresMin}
                        className={inputClassName}
                        {...register('expires_at_input', {
                          required: 'יש לבחור תאריך ושעה',
                          validate: (v) => {
                            if (!v) return true
                            const t = v.slice(0, 16)
                            if (t <= expiresMin) {
                              return startMode === 'later'
                                ? 'שעת הסיום חייבת להיות אחרי שעת ההתחלה'
                                : 'התאריך חייב להיות בעתיד'
                            }
                            return true
                          },
                        })}
                      />
                    </FormField>
                  )}
                </div>
              )}
            />

            {expiryPreview && (
              <p className="text-sm font-medium text-(--color-primary)">{expiryPreview}</p>
            )}

            {(isExpiryBeforeStart || submitPastExpiryError) && (
              <p className="rounded-md bg-(--color-danger-bg) px-2.5 py-1.5 text-sm text-(--color-danger-text)">
                {startMode === 'later'
                  ? 'שעת הסיום חייבת להיות אחרי שעת ההתחלה.'
                  : 'שעת הסיום חייבת להיות בעתיד.'}
              </p>
            )}
          </>
        )}

        {error && (
          <div className="rounded-md bg-(--color-danger-bg) px-2.5 py-2 text-sm text-(--color-danger-text)">
            {error.message}
          </div>
        )}

        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="inline-flex items-center justify-center rounded-lg border border-(--color-border) bg-(--color-bg-surface) px-4 py-2 text-sm font-medium text-(--color-text-secondary) transition hover:bg-(--color-primary-soft) disabled:opacity-60"
          >
            ביטול
          </button>
          <button
            type="submit"
            disabled={
              isSubmitting ||
              !phoneSelection ||
              isExistingOpenGrant ||
              isStartInPast ||
              isExpiryBeforeStart
            }
            className="inline-flex items-center justify-center rounded-lg bg-(--color-primary) px-4 py-2 text-sm font-medium text-white transition hover:bg-(--color-primary-hover) disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? 'שומר...' : 'הוסף'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
