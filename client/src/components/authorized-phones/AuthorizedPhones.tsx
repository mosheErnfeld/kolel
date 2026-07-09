import { useState, useMemo, useCallback } from 'react'
import { DataTable } from '../ag-grid-table/DataTable'
import { LoadingPage } from '../LoadingPage'
import { AUTHORIZED_PHONE_COLUMN_DEFS } from '../../constants/authorizedPhonesColumns'
import { useStickyOffset } from '../../hooks/useStickyOffset'
import { useIsraelNowTick } from '../../hooks/useIsraelNowTick'
import {
  getPhoneGrantStatus,
  getPhoneStatusBadgeFromPhone,
  type BadgeConfig,
  type GrantTemporalStatus,
} from '../../utils/grantUtils'
import type { AuthorizedPhone } from '../../types/authorizedPhone.type'
import type { ApiError } from '../../api/apiError'
import type { RowClickedEvent } from 'ag-grid-community'

// ─── types ────────────────────────────────────────────────────────────────────

type PhoneFilter = 'active' | 'expired' | 'all'

export type PhoneRow = AuthorizedPhone & {
  _grantStatus: GrantTemporalStatus
  _statusBadge: BadgeConfig
}

type AuthorizedPhonesProps = {
  data: AuthorizedPhone[] | undefined
  isLoading: boolean
  isError: boolean
  error: ApiError | null
  onAddClick: () => void
  onRowClick: (phone: AuthorizedPhone) => void
}

// ─── component ────────────────────────────────────────────────────────────────

export function AuthorizedPhones({
  data,
  isLoading,
  isError,
  error,
  onAddClick,
  onRowClick,
}: AuthorizedPhonesProps) {
  const { ref: topRef, offset: stickyTopOffset } = useStickyOffset()
  const [filter, setFilter] = useState<PhoneFilter>('active')
  const now = useIsraelNowTick()

  const phonesWithStatus: PhoneRow[] = useMemo(
    () =>
      (data ?? []).map((p) => ({
        ...p,
        _grantStatus: getPhoneGrantStatus(p, now),
        _statusBadge: getPhoneStatusBadgeFromPhone(p, now),
      })),
    [data, now],
  )

  const activeCount = useMemo(
    () => phonesWithStatus.filter((p) => p._grantStatus !== 'ended').length,
    [phonesWithStatus],
  )
  const expiredCount = useMemo(
    () => phonesWithStatus.filter((p) => p._grantStatus === 'ended').length,
    [phonesWithStatus],
  )

  const filtered = useMemo(() => {
    if (filter === 'active') return phonesWithStatus.filter((p) => p._grantStatus !== 'ended')
    if (filter === 'expired') return phonesWithStatus.filter((p) => p._grantStatus === 'ended')
    return phonesWithStatus
  }, [phonesWithStatus, filter])

  const tabs = useMemo<{ key: PhoneFilter; label: string; count: number }[]>(
    () => [
      { key: 'active', label: 'פעילים', count: activeCount },
      { key: 'expired', label: 'פגי תוקף', count: expiredCount },
      { key: 'all', label: 'הכל', count: phonesWithStatus.length },
    ],
    [activeCount, expiredCount, phonesWithStatus.length],
  )

  const handleRowClicked = useCallback(
    (event: RowClickedEvent<PhoneRow>) => {
      if (event.data) onRowClick(event.data)
    },
    [onRowClick],
  )

  if (isLoading) {
    return <LoadingPage message="טוען טלפונים מורשים..." />
  }

  if (isError) {
    return (
      <section className="rounded-xl border border-red-200 bg-red-50 p-7 text-red-700 shadow-sm">
        שגיאה בטעינת טלפונים מורשים: {error?.message ?? 'שגיאה לא ידועה'}
      </section>
    )
  }

  return (
    <section className="flex flex-1 flex-col rounded-xl border border-(--color-border) bg-(--color-bg-surface) p-7 shadow-sm">
      {/* sticky header */}
      <div
        ref={topRef}
        className="sticky top-0 z-20 -mx-7 mb-4 border-b border-(--color-border) bg-(--color-bg-surface) px-7 pb-4 pt-1"
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
          <div className="min-w-0">
            <h2 className="text-xl font-semibold text-(--color-text-primary)">טלפונים מורשים</h2>
            <p className="mt-1 text-sm text-(--color-text-secondary)">
              ניהול מספרי טלפון מורשים לדיווח כניסה ויציאה.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2 sm:mt-0.5">
            <button
              type="button"
              onClick={onAddClick}
              className="inline-flex items-center justify-center rounded-lg bg-(--color-primary) px-4 py-2 text-sm font-medium text-white transition hover:bg-(--color-primary-hover)"
            >
              הוסף מספר
            </button>
          </div>
        </div>
      </div>

      {/* filter tabs */}
      <div className="mb-3 flex flex-wrap gap-2">
        {tabs.map(({ key, label, count }) => {
          const isSelected = filter === key
          return (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={[
                'flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium transition',
                isSelected
                  ? 'border-(--color-primary) bg-(--color-primary-soft) text-(--color-primary)'
                  : 'border-(--color-border) bg-(--color-bg-surface) text-(--color-text-secondary) hover:border-(--color-primary)/40 hover:bg-(--color-primary-soft)',
              ].join(' ')}
            >
              {label}
              <span className="text-xs opacity-60">{count}</span>
            </button>
          )
        })}
      </div>

      {/* data table */}
      <DataTable<PhoneRow>
        rowData={filtered}
        columnDefs={AUTHORIZED_PHONE_COLUMN_DEFS}
        stickyTopOffset={stickyTopOffset}
        onRowClicked={handleRowClicked}
        getRowId={({ data: row }) => String(row.id)}
      />
    </section>
  )
}
