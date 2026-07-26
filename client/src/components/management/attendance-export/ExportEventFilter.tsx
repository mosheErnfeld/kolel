import { useId } from 'react'
import { AccordionItem } from '../../ui/AccordionItem'
import { TriStateCheckbox } from '../../ui/TriStateCheckbox'
import {
  ALL_EXPORT_EVENT_FILTER_IDS,
  EXPORT_EVENT_FILTER_GROUPS,
  EXPORT_PENDING_ATTENTION_SHORTCUT,
  type ExportEventFilterDef,
  type ExportEventFilterGroup,
} from '../../../constants/attendanceExport'
import type { ExportFilterId } from '../../../types/attendance.type'

type Props = {
  value: ExportFilterId[]
  onChange: (value: ExportFilterId[]) => void
}

const actionBtn =
  'rounded-lg border border-(--color-border) bg-(--color-bg-surface) px-3 py-2 text-xs text-(--color-text-secondary) transition hover:bg-(--color-primary-soft) hover:text-(--color-primary)'

const TOTAL_FILTERS = ALL_EXPORT_EVENT_FILTER_IDS.length

export function ExportEventFilter({ value, onChange }: Props) {
  const hintIdPrefix = useId()
  const selected = new Set(value)

  /** כל שינוי עובר כאן - קריאת onChange אחת, בסדר הקנוני ובלי כפילויות. */
  const setSelection = (ids: Iterable<ExportFilterId>) => {
    const next = new Set(ids)
    onChange(ALL_EXPORT_EVENT_FILTER_IDS.filter((id) => next.has(id)))
  }

  const toggle = (id: ExportFilterId) => {
    const next = new Set(selected)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setSelection(next)
  }

  const setGroup = (group: ExportEventFilterGroup, checked: boolean) => {
    const next = new Set(selected)
    for (const filter of group.filters) {
      if (checked) next.add(filter.id)
      else next.delete(filter.id)
    }
    setSelection(next)
  }

  const masterStateOf = (group: ExportEventFilterGroup): boolean | 'mixed' => {
    const count = group.filters.filter((filter) => selected.has(filter.id)).length
    if (count === 0) return false
    return count === group.filters.length ? true : 'mixed'
  }

  const summary =
    value.length === TOTAL_FILTERS
      ? `כל האירועים (${TOTAL_FILTERS})`
      : value.length === 0
        ? 'לא נבחרו אירועים'
        : `${value.length} מתוך ${TOTAL_FILTERS} נבחרו`

  const renderFilter = (filter: ExportEventFilterDef) => {
    const hintId = filter.hint ? `${hintIdPrefix}-${filter.id}` : undefined
    return (
      <div key={filter.id}>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-(--color-text-primary)">
          <input
            type="checkbox"
            checked={selected.has(filter.id)}
            onChange={() => toggle(filter.id)}
            aria-describedby={hintId}
            className="h-4 w-4 shrink-0 rounded border-(--color-border)"
          />
          <span>{filter.label}</span>
        </label>
        {filter.hint && (
          <p id={hintId} className="mt-0.5 ps-6 text-xs text-(--color-text-muted)">
            {filter.hint}
          </p>
        )}
      </div>
    )
  }

  return (
    <AccordionItem title="אירועים" description={summary}>
      <div className="flex flex-col gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelection(EXPORT_PENDING_ATTENTION_SHORTCUT.filterIds)}
              className={actionBtn}
            >
              {EXPORT_PENDING_ATTENTION_SHORTCUT.label}
            </button>
            <div className="ms-auto flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSelection(ALL_EXPORT_EVENT_FILTER_IDS)}
                className={actionBtn}
              >
                בחר הכל
              </button>
              <button type="button" onClick={() => setSelection([])} className={actionBtn}>
                נקה
              </button>
            </div>
          </div>
          <p className="mt-1.5 text-xs text-(--color-text-muted)">
            הקיצור מסמן יציאה אוטומטית, ממתין לטופס וממתין לאישור, ומנקה את השאר.
          </p>
        </div>

        {EXPORT_EVENT_FILTER_GROUPS.map((group) => (
          <fieldset key={group.legend} className="flex flex-col gap-2">
            <legend className="mb-1 text-xs font-medium text-(--color-text-secondary)">
              {group.legend}
            </legend>
            {group.masterLabel && (
              <TriStateCheckbox
                checked={masterStateOf(group)}
                onChange={(next) => setGroup(group, next)}
                label={group.masterLabel}
              />
            )}
            <div className={`flex flex-col gap-2${group.masterLabel ? ' ps-6' : ''}`}>
              {group.filters.map(renderFilter)}
            </div>
          </fieldset>
        ))}
      </div>
    </AccordionItem>
  )
}
