import type { UseFormRegister } from 'react-hook-form'
import { ArrowUp, ArrowDown } from 'lucide-react'
import { AccordionItem } from '../../ui/AccordionItem'
import { TriStateCheckbox } from '../../ui/TriStateCheckbox'
import {
  getBonusBlockMoveTarget,
  getMoveTargetWithinBonusBlock,
  type IndexedColumn,
} from '../../../utils/exportColumnOrder'
import type {
  AttendanceExportConfig,
  ExportColumnConfig,
  ExportColumnId,
} from '../../../types/attendance.type'

type Props = {
  bonuses: IndexedColumn[]
  columns: ExportColumnConfig[]
  getFieldKey: (index: number) => string
  register: UseFormRegister<AttendanceExportConfig>
  labelOf: (id: ExportColumnId) => string
  showMoveButtons: boolean
  onMasterChange: (next: boolean) => void
  onMoveBlock: (direction: 'up' | 'down') => void
  onMoveBonus: (index: number, direction: 'up' | 'down') => void
}

const moveBtn =
  'inline-flex h-8 w-8 items-center justify-center rounded-lg text-(--color-text-muted) transition hover:bg-(--color-primary-soft) hover:text-(--color-primary) disabled:cursor-not-allowed disabled:opacity-40'
const rowClass =
  'flex items-center gap-3 px-2 py-2 text-sm text-(--color-text-primary)'

export function ExportBonusColumnGroup({
  bonuses,
  columns,
  getFieldKey,
  register,
  labelOf,
  showMoveButtons,
  onMasterChange,
  onMoveBlock,
  onMoveBonus,
}: Props) {
  const shownBonuses = bonuses.filter((b) => b.visible).length
  const totalBonuses = bonuses.length
  const masterChecked: boolean | 'mixed' =
    shownBonuses === 0 ? false : shownBonuses === totalBonuses ? true : 'mixed'

  const blockUp = showMoveButtons ? getBonusBlockMoveTarget(columns, 'up') : null
  const blockDown = showMoveButtons ? getBonusBlockMoveTarget(columns, 'down') : null

  return (
    <AccordionItem
      title="בונוסים"
      description={`${shownBonuses} מוצגות מתוך ${totalBonuses}`}
      defaultOpen={false}
      action={
        <>
          <TriStateCheckbox
            checked={masterChecked}
            onChange={onMasterChange}
            label="הצג בונוסים"
          />
          {showMoveButtons && (
            <>
              <button
                type="button"
                onClick={() => onMoveBlock('up')}
                disabled={blockUp == null}
                aria-label="הזז את עמודות הבונוס מעלה"
                className={moveBtn}
              >
                <ArrowUp className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onMoveBlock('down')}
                disabled={blockDown == null}
                aria-label="הזז את עמודות הבונוס מטה"
                className={moveBtn}
              >
                <ArrowDown className="h-4 w-4" />
              </button>
            </>
          )}
        </>
      }
    >
      <ul className="divide-y divide-(--color-border)">
        {bonuses.map((col) => {
          const label = labelOf(col.id)
          const upTarget = col.visible
            ? getMoveTargetWithinBonusBlock(columns, col.index, 'up')
            : null
          const downTarget = col.visible
            ? getMoveTargetWithinBonusBlock(columns, col.index, 'down')
            : null
          return (
            <li key={getFieldKey(col.index)} className={rowClass}>
              <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
                <input
                  type="checkbox"
                  className="h-4 w-4 shrink-0 rounded border-(--color-border)"
                  {...register(`columns.${col.index}.visible` as const)}
                />
                <span className="truncate font-medium">{label}</span>
              </label>
              {showMoveButtons && col.visible && (
                <>
                  <button
                    type="button"
                    onClick={() => onMoveBonus(col.index, 'up')}
                    disabled={upTarget == null}
                    aria-label={`הזז את ${label} מעלה`}
                    className={moveBtn}
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onMoveBonus(col.index, 'down')}
                    disabled={downTarget == null}
                    aria-label={`הזז את ${label} מטה`}
                    className={moveBtn}
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                </>
              )}
            </li>
          )
        })}
      </ul>
    </AccordionItem>
  )
}
