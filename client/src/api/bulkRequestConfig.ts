import type { AxiosRequestConfig } from 'axios'

/**
 * Shared axios config for bulk-import endpoints (`POST /api/<domain>/bulk`).
 *
 * Bulk endpoints use 207 (partial success) and 422 (all failed) as success-shaped
 * responses whose body is `{ inserted, failed }`. axios's default `validateStatus`
 * rejects 422 — without this override, the global error interceptor would treat
 * the response as an error and the result screen would never render.
 */
export const bulkRequestConfig: AxiosRequestConfig = {
  validateStatus: (status) => (status >= 200 && status < 300) || status === 422,
}
