/**
 * Shared "validity interval" SQL helpers.
 *
 * A validity interval is any row with `valid_from` (DATE NOT NULL) and a nullable
 * `valid_to` (DATE). Both `avreich_active_periods` and `avreich_sedarim` are such
 * intervals. The boundary is **inclusive**: the row is active on date D when
 *   valid_from <= D AND (valid_to IS NULL OR valid_to >= D)
 * and "not ended" as of D when
 *   valid_to IS NULL OR valid_to >= D
 *
 * These builders return SQL fragments containing `?` placeholders. The caller binds
 * the date param(s) in the SAME order the fragments appear in the final query.
 * Pure string helpers — no DB access — so any repository may import them and there
 * is a single source of truth for the inclusive boundary (no drift between domains).
 */

/**
 * "Active on date" predicate for `alias`. Binds the date param **twice**
 * (`valid_from <= ?`, then `valid_to >= ?`).
 */
export function ACTIVE_ON_DATE(alias) {
  return `(${alias}.valid_from <= ? AND (${alias}.valid_to IS NULL OR ${alias}.valid_to >= ?))`;
}

/**
 * "Not ended as of date" predicate for `alias`. Binds the date param **once**
 * (`valid_to >= ?`). Includes future-dated rows (`valid_from > today`).
 */
export function NOT_ENDED(alias) {
  return `(${alias}.valid_to IS NULL OR ${alias}.valid_to >= ?)`;
}

/**
 * Correlated subquery returning `column` of the EARLIEST not-ended interval for a
 * parent row (`<parentAlias>.id`). This is the "effective" interval: the one that
 * contains today if active/ending, otherwise the upcoming future interval. Returns
 * NULL only when the subject has no not-ended interval (fully ended).
 *
 * Binds the date param **once** (inside NOT_ENDED).
 */
export function effectivePeriodColumn({ table, fkColumn, parentAlias, column }) {
  return `(SELECT ip.${column} FROM ${table} ip
   WHERE ip.${fkColumn} = ${parentAlias}.id
     AND ${NOT_ENDED("ip")}
   ORDER BY ip.valid_from ASC
   LIMIT 1)`;
}
