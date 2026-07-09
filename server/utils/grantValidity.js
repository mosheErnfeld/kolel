/**
 * DATETIME validity helpers for phone_authorization_grants.
 *
 * valid_from is inclusive; expires_at is exclusive (expired at exactly expires_at).
 * Active at instant T when:
 *   valid_from <= T AND (expires_at IS NULL OR expires_at > T)
 *
 * Callers bind `nowIsrael` from toIsraelDatetime(new Date()) — never NOW() in SQL.
 */

/**
 * "Active on instant" for `alias`. Binds nowIsrael **twice** (valid_from, expires_at).
 */
export function ACTIVE_ON_DT(alias) {
  return `(${alias}.valid_from <= ? AND (${alias}.expires_at IS NULL OR ${alias}.expires_at > ?))`;
}

/**
 * "Not ended as of instant" for `alias`. Binds nowIsrael **once**.
 * Includes future grants (valid_from > now).
 */
export function NOT_ENDED_DT(alias) {
  return `(${alias}.expires_at IS NULL OR ${alias}.expires_at > ?)`;
}
