import type { AuthorizedPhone, PhoneAuthorizationGrant } from '../types/authorizedPhone.type'

// ─── types ────────────────────────────────────────────────────────────────────

export type BadgeConfig = {
  label: string
  dotColor: string
  textColor: string
}

export type GrantTemporalStatus = 'future' | 'active' | 'ending' | 'ended'

// ─── shared constants ─────────────────────────────────────────────────────────

export const DURATION_PRESETS = [
  { label: "10 ד׳", minutes: 10 },
  { label: "20 ד׳", minutes: 20 },
  { label: "30 ד׳", minutes: 30 },
  { label: 'שעה', minutes: 60 },
] as const

const ISRAEL_TZ = 'Asia/Jerusalem'

// ─── datetime-local helpers (Slice 1) ────────────────────────────────────────

/** `"2026-06-02 16:30:00"` → `"2026-06-02T16:30"` - חיתוך טקסטואלי, בלי Date */
export function serverDatetimeToInputValue(s: string | null): string {
  if (!s || s.length < 16) return ''
  return `${s.slice(0, 10)}T${s.slice(11, 16)}`
}

/** `YYYY-MM-DDTHH:MM` → תצוגה DD/MM HH:MM */
export function formatLocalMinutePreview(t: string): string {
  if (!t || t.length < 16) return ''
  return `${t.slice(8, 10)}/${t.slice(5, 7)} ${t.slice(11, 13)}:${t.slice(14, 16)}`
}

/**
 * הוספת דקות ל-T-form שעון-קיר (אריתמטיקת UTC טהורה, בלי TZ דפדפן).
 */
export function addMinutesToWallClock(local: string, minutes: number): string {
  if (!local || local.length < 16 || !minutes || minutes <= 0) return ''
  const head = local.slice(0, 16)
  const d = new Date(`${head}:00Z`)
  if (isNaN(d.getTime())) return ''
  d.setUTCMinutes(d.getUTCMinutes() + minutes)
  const y = d.getUTCFullYear()
  const mo = String(d.getUTCMonth() + 1).padStart(2, '0')
  const day = String(d.getUTCDate()).padStart(2, '0')
  const h = String(d.getUTCHours()).padStart(2, '0')
  const mi = String(d.getUTCMinutes()).padStart(2, '0')
  return `${y}-${mo}-${day}T${h}:${mi}`
}

export type GrantExpiryMode = 'duration' | 'datetime'

/**
 * מחשב T-form שעון ישראל לשליחה ל-API.
 * @param base `'now'` או T-form / מחרוזת שרת - בסיס לחישוב משך
 */
export function computeGrantDatetimeFromBase(
  base: 'now' | string,
  mode: GrantExpiryMode,
  durationMinutes: number,
  datetimeInput: string,
): string {
  if (mode === 'datetime') {
    return datetimeInput ? datetimeInput.slice(0, 16) : ''
  }
  const baseLocal =
    base === 'now'
      ? instantToIsraelLocal(new Date())
      : base.includes('T')
        ? base.slice(0, 16)
        : serverDatetimeToInputValue(base) || base.slice(0, 16)
  return addMinutesToWallClock(baseLocal, durationMinutes)
}

/** instant → `YYYY-MM-DDTHH:MM` בשעון ישראל */
export function instantToIsraelLocal(d: Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: ISRAEL_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(d)
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '00'
  const h = get('hour') === '24' ? '00' : get('hour')
  return `${get('year')}-${get('month')}-${get('day')}T${h}:${get('minute')}`
}

// ─── date formatting ──────────────────────────────────────────────────────────

/**
 * מפרמט string תאריך "YYYY-MM-DD HH:MM:SS" (כפי שמגיע מהשרת) ל-"DD/MM HH:MM".
 * מחזיר '—' עבור null.
 */
export function formatGrantTime(s: string | null): string {
  if (!s) return '—'
  return `${s.slice(8, 10)}/${s.slice(5, 7)} ${s.slice(11, 13)}:${s.slice(14, 16)}`
}

// ─── grant label vocabulary (single source of truth) ──────────────────────────
export const GRANT_START_PREFIX = 'יופעל מ-'
export const GRANT_EXPIRY_PREFIX = 'יפוג ב-'

export const GRANT_ACTIVE_PERMANENT_LABEL = 'פעיל קבוע'
export const GRANT_ENDED_LABEL = 'פג תוקף'

export const GRANT_DURATION_MODE_LABEL = 'משך זמן'
export const GRANT_START_DATETIME_MODE_LABEL = 'מתאריך ושעה'
export const GRANT_EXPIRY_DATETIME_MODE_LABEL = 'עד תאריך ושעה'

/** קלט פורמט-שרת "YYYY-MM-DD HH:MM:SS" - לתגים/באנרים */
export const formatGrantStartFromServer = (s: string | null) =>
  `${GRANT_START_PREFIX}${formatGrantTime(s)}`
export const formatGrantExpiryFromServer = (s: string | null) =>
  `${GRANT_EXPIRY_PREFIX}${formatGrantTime(s)}`

/** קלט T-form "YYYY-MM-DDTHH:MM" - ל-previews בטפסים */
export const formatGrantStartFromInput = (t: string) =>
  `${GRANT_START_PREFIX}${formatLocalMinutePreview(t)}`
export const formatGrantExpiryFromInput = (t: string) =>
  `${GRANT_EXPIRY_PREFIX}${formatLocalMinutePreview(t)}`

// ─── grant temporal status (Slice 2) ─────────────────────────────────────────

/**
 * סטטוס grant ביחס ל-now.
 * now ו-valid_from/expires_at חייבים להיות בפורמט T-form: "YYYY-MM-DDTHH:MM".
 * גבול: valid_from inclusive, expires_at EXCLUSIVE.
 */
export function getGrantTemporalStatus(
  validFrom: string | null,
  expiresAt: string | null,
  now: string,
): GrantTemporalStatus {
  if (validFrom == null) return 'ended'
  if (validFrom > now) return 'future'
  if (expiresAt == null) return 'active'
  if (expiresAt > now) return 'ending'
  return 'ended'
}

function toMinuteForm(serverOrNull: string | null): string | null {
  if (serverOrNull == null) return null
  const v = serverDatetimeToInputValue(serverOrNull)
  return v || null
}

export function getPhoneStatusBadge(
  effectiveValidFrom: string | null,
  effectiveExpiresAt: string | null,
  now: string,
): BadgeConfig {
  const status = getGrantTemporalStatus(
    toMinuteForm(effectiveValidFrom),
    toMinuteForm(effectiveExpiresAt),
    now,
  )
  switch (status) {
    case 'future':
      return {
        label: formatGrantStartFromServer(effectiveValidFrom),
        dotColor: '#3b82f6',
        textColor: '#1d4ed8',
      }
    case 'active':
      return { label: GRANT_ACTIVE_PERMANENT_LABEL, dotColor: '#16a34a', textColor: '#15803d' }
    case 'ending':
      return {
        label: formatGrantExpiryFromServer(effectiveExpiresAt),
        dotColor: '#d97706',
        textColor: '#92400e',
      }
    case 'ended':
      return {
        label: GRANT_ENDED_LABEL,
        dotColor: 'var(--color-text-muted)',
        textColor: 'var(--color-text-muted)',
      }
  }
}

export function getPhoneStatusBadgeFromPhone(phone: AuthorizedPhone, now: string): BadgeConfig {
  return getPhoneStatusBadge(
    phone.effective_grant_valid_from,
    phone.effective_grant_expires_at,
    now,
  )
}

export function getGrantBadge(grant: PhoneAuthorizationGrant, now: string): BadgeConfig {
  return getPhoneStatusBadge(grant.valid_from, grant.expires_at, now)
}

/** מחזיר רק את ה-label של הסטטוס (לשימוש בתצוגות טקסט-בלבד, כגון dropdown) */
export function getPhoneStatusLabel(phone: AuthorizedPhone, now: string): string {
  return getPhoneStatusBadgeFromPhone(phone, now).label
}

export function getPhoneGrantStatus(phone: AuthorizedPhone, now: string): GrantTemporalStatus {
  return getGrantTemporalStatus(
    toMinuteForm(phone.effective_grant_valid_from),
    toMinuteForm(phone.effective_grant_expires_at),
    now,
  )
}
