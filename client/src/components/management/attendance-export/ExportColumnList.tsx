import { Fragment, useMemo } from 'react'
import {
  useFieldArray,
  useWatch,
  type Control,
  type UseFormRegister,
} from 'react-hook-form'
import { ArrowUp, ArrowDown, Lock } from 'lucide-react'
import { AccordionItem } from '../../ui/AccordionItem'
import {
  FIXED_EXPORT_COLUMNS,
  buildBonusColumnDefs,
  createDefaultExportConfig,
  getSystemExportColumnDef,
} from '../../../constants/attendanceExport'
import type {
  AttendanceExportBonusColumn,
  AttendanceExportConfig,
  ExportColumnId,
} from '../../../types/attendance.type'

type Props = {
  control: Control<AttendanceExportConfig>
  register: UseFormRegister<AttendanceExportConfig>
  bonusColumns: AttendanceExportBonusColumn[]
}

const smallBtn =
  'rounded-lg border border-(--color-border) bg-(--color-bg-surface) px-3 py-2 text-xs text-(--color-text-secondary) transition hover:bg-(--color-primary-soft) hover:text-(--color-primary)'
const moveBtn =
  'inline-flex h-8 w-8 items-center justify-center rounded-lg text-(--color-text-muted) transition hover:bg-(--color-primary-soft) hover:text-(--color-primary) disabled:cursor-not-allowed disabled:opacity-40'

export function ExportColumnList({ control, register, bonusColumns }: Props) {
  const { fields, move, replace } = useFieldArray({
    control,
    name: 'columns',
    keyName: '_key',
  })
  const watched = useWatch({ control, name: 'columns' }) ?? []

  const labelById = useMemo(() => {
    const map = new Map<string, string>()
    for (const def of buildBonusColumnDefs(bonusColumns)) map.set(def.id, def.header)
    return map
  }, [bonusColumns])

  const labelOf = (id: ExportColumnId): string =>
    id.startsWith('bonus:')
      ? (labelById.get(id) ?? id)
      : (getSystemExportColumnDef(id)?.header ?? id)

  const defaultOrder = useMemo(
    () => createDefaultExportConfig(bonusColumns).columns.map((c) => c.id),
    [bonusColumns],
  )

  const total = 2 + watched.length
  const shown = 2 + watched.filter((c) => c.visible).length
  const isOriginalOrder =
    fields.length === defaultOrder.length &&
    fields.every((f, i) => f.id === defaultOrder[i])
  const summary = `${shown} מוצגות מתוך ${total} · ${
    isOriginalOrder ? 'בסדר המקורי' : 'בסדר מותאם'
  }`

  const firstBonusIndex = fields.findIndex((f) => String(f.id).startsWith('bonus:'))

  const setAllVisible = (visible: boolean) => {
    replace(watched.map((c) => ({ id: c.id, visible })))
  }

  return (
    <AccordionItem title="עמודות" description={summary}>
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setAllVisible(true)} className={smallBtn}>
            בחר הכל
          </button>
          <button type="button" onClick={() => setAllVisible(false)} className={smallBtn}>
            נקה
          </button>
        </div>

        <ul className="divide-y divide-(--color-border) rounded-lg border border-(--color-border)">
          {FIXED_EXPORT_COLUMNS.map((col) => (
            <li
              key={col.id}
              className="flex items-center gap-3 px-4 py-2.5 text-sm text-(--color-text-muted)"
            >
              <Lock className="h-4 w-4 shrink-0" />
              <span className="flex-1 truncate font-medium">{col.header}</span>
            </li>
          ))}

          {fields.map((field, idx) => (
            <Fragment key={field._key}>
              {idx === firstBonusIndex && firstBonusIndex > 0 && (
                <li className="bg-(--color-bg-app) px-4 py-1 text-xs text-(--color-text-muted)">
                  בונוסים
                </li>
              )}
              <li className="flex items-center gap-3 px-4 py-2.5 text-sm text-(--color-text-primary)">
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-(--color-border)"
                  {...register(`columns.${idx}.visible` as const)}
                />
                <span className="flex-1 truncate font-medium">{labelOf(field.id)}</span>
                <button
                  type="button"
                  onClick={() => move(idx, idx - 1)}
                  disabled={idx === 0}
                  aria-label={`הזז את ${labelOf(field.id)} מעלה`}
                  className={moveBtn}
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => move(idx, idx + 1)}
                  disabled={idx === fields.length - 1}
                  aria-label={`הזז את ${labelOf(field.id)} מטה`}
                  className={moveBtn}
                >
                  <ArrowDown className="h-4 w-4" />
                </button>
              </li>
            </Fragment>
          ))}
        </ul>
      </div>
    </AccordionItem>
  )
}
