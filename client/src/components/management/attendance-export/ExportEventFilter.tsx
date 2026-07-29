import { useId } from 'react'
import { ExportGroupSection } from './ExportGroupSection'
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

const TOTAL_FILTERS = ALL_EXPORT_EVENT_FILTER_IDS.length
const PENDING_ATTENTION_SET = new Set(EXPORT_PENDING_ATTENTION_SHORTCUT.filterIds)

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

  const allSelected = value.length === TOTAL_FILTERS
  const noneSelected = value.length === 0
  const isPendingAttentionActive =
    value.length === PENDING_ATTENTION_SET.size && value.every((id) => PENDING_ATTENTION_SET.has(id))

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
    <ExportGroupSection
      title="אירועים"
      summary={summary}
      actions={[
        { label: 'בחר הכל', onClick: () => setSelection(ALL_EXPORT_EVENT_FILTER_IDS), disabled: allSelected },
        { label: 'נקה', onClick: () => setSelection([]), disabled: noneSelected },
        {
          label: EXPORT_PENDING_ATTENTION_SHORTCUT.label,
          onClick: () => setSelection(EXPORT_PENDING_ATTENTION_SHORTCUT.filterIds),
          disabled: isPendingAttentionActive,
        },
      ]}
      actionsHint="הקיצור מסמן יציאה אוטומטית, ממתין לטופס וממתין לאישור, ומנקה את השאר."
    >
      <div className="flex flex-col gap-4">
        {EXPORT_EVENT_FILTER_GROUPS.map((group) => (
          <fieldset key={group.legend} className="flex min-w-0 flex-col gap-2">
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
    </ExportGroupSection>
  )
}
