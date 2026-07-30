import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import type { SederPatternGroup } from '../../types/calendar.type'
import { ErrorPanel } from '../ui/ErrorPanel'
import { formatDateHe, todayISO } from '../../utils/time'
import {
  FALLBACK_PATTERN_DAYS,
  formatPatternDaysLabel,
  toPatternDays,
} from '../../utils/calendarHelpers'

type SederPatternPopoverProps = {
  sederName: string
  group: SederPatternGroup | null
  isLoading: boolean
  isError: boolean
}

export function SederPatternPopover({
  sederName,
  group,
  isLoading,
  isError,
}: SederPatternPopoverProps) {
  const [showHistory, setShowHistory] = useState(false)

  return (
    <div className="flex flex-col gap-3">
      <h3 className="text-sm font-semibold text-(--color-text-primary)">
        תבנית שבועית - {sederName}
      </h3>

      {isLoading ? (
        <div
          className="flex items-center justify-center py-4"
          role="status"
          aria-label="טוען..."
        >
          <Loader2 className="h-5 w-5 animate-spin text-(--color-primary)" />
        </div>
      ) : isError ? (
        <ErrorPanel variant="compact" message="שגיאה בטעינת התבנית." />
      ) : !group ? (
        <p className="rounded-lg border border-dashed border-(--color-border) bg-(--color-bg-app) px-3 py-4 text-center text-sm text-(--color-text-muted)">
          הסדר לא נמצא ברשימת התבניות.
        </p>
      ) : (
        <>
          <div className="rounded-lg border border-(--color-primary) bg-(--color-primary-soft) px-3 py-2">
            {group.effective ? (
              <>
                <p className="text-sm font-medium text-(--color-text-primary)">
                  {formatPatternDaysLabel(toPatternDays(group.effective))}
                </p>
                <p className="text-xs text-(--color-text-secondary)">
                  חלה מתאריך {formatDateHe(group.effective.effective_from)}
                </p>
              </>
            ) : (
              <>
                <p className="text-sm font-medium text-(--color-text-primary)">
                  אין תבנית שמורה - ברירת מחדל
                </p>
                <p className="text-sm text-(--color-text-secondary)">
                  {formatPatternDaysLabel(FALLBACK_PATTERN_DAYS)}
                </p>
              </>
            )}
          </div>

          {group.history.length > 0 && (
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => setShowHistory((v) => !v)}
                className="self-start text-xs font-medium text-(--color-primary) transition hover:underline"
              >
                {showHistory
                  ? 'הסתר היסטוריה'
                  : `הצג היסטוריה (${group.history.length})`}
              </button>
              {showHistory && (
                <ul className="flex flex-col gap-1.5">
                  {group.history.map((row) => {
                    const isEffective = group.effective?.id === row.id
                    const isFuture = !isEffective && row.effective_from > todayISO()
                    return (
                      <li
                        key={row.id}
                        className={`flex flex-col gap-0.5 rounded-md border px-2.5 py-1.5 text-xs ${
                          isEffective
                            ? 'border-(--color-primary) bg-(--color-primary-soft)'
                            : 'border-(--color-border) bg-(--color-bg-app)'
                        }`}
                      >
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-medium text-(--color-text-primary)">
                            מתאריך {formatDateHe(row.effective_from)}
                          </span>
                          {isEffective && (
                            <span className="rounded-full bg-(--color-primary) px-2 py-0.5 font-medium text-white">
                              חלה כרגע
                            </span>
                          )}
                          {isFuture && (
                            <span className="rounded-full bg-(--color-warning-bg) px-2 py-0.5 font-medium text-(--color-warning-text)">
                              עתידי
                            </span>
                          )}
                        </div>
                        <span className="text-(--color-text-secondary)">
                          {formatPatternDaysLabel(toPatternDays(row))}
                        </span>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          )}
        </>
      )}
    </div>
  )
}
