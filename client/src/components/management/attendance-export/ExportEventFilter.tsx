import { AccordionItem } from '../../ui/AccordionItem'
import {
  EXPORT_EVENT_FILTER_GROUPS,
  EXPORT_PENDING_ATTENTION_FILTER,
} from '../../../constants/attendanceExport'
import type { ExportFilterId } from '../../../types/attendance.type'

type Props = {
  value: ExportFilterId[]
  onChange: (value: ExportFilterId[]) => void
}

export function ExportEventFilter({ value, onChange }: Props) {
  const selected = new Set(value)

  const toggle = (id: ExportFilterId) => {
    if (selected.has(id)) onChange(value.filter((x) => x !== id))
    else onChange([...value, id])
  }

  const summary =
    value.length === 0 ? 'כל השורות - אין מסנן פעיל' : `${value.length} מסננים פעילים`

  const checkbox = (id: ExportFilterId, label: string) => (
    <label
      key={id}
      className="flex cursor-pointer items-center gap-2 text-sm text-(--color-text-primary)"
    >
      <input
        type="checkbox"
        checked={selected.has(id)}
        onChange={() => toggle(id)}
        className="h-4 w-4 rounded border-(--color-border)"
      />
      <span>{label}</span>
    </label>
  )

  return (
    <AccordionItem title="אירועים" description={summary}>
      <div className="flex flex-col gap-4">
        {EXPORT_EVENT_FILTER_GROUPS.map((group) => (
          <fieldset key={group.legend} className="flex flex-col gap-2">
            <legend className="mb-1 text-xs font-medium text-(--color-text-secondary)">
              {group.legend}
            </legend>
            {group.filters.map((f) => checkbox(f.id, f.label))}
          </fieldset>
        ))}

        <fieldset className="flex flex-col gap-2 border-t border-(--color-border) pt-3">
          <legend className="mb-1 text-xs font-medium text-(--color-text-secondary)">
            קיצור
          </legend>
          {checkbox(EXPORT_PENDING_ATTENTION_FILTER.id, EXPORT_PENDING_ATTENTION_FILTER.label)}
        </fieldset>
      </div>
    </AccordionItem>
  )
}
