import { useMemo } from 'react'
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
import {
  getBonusBlockEntries,
  getBonusBlockMoveTarget,
  getBonusBlockRange,
  getMoveTarget,
  getMoveTargetWithinBonusBlock,
  isBonusId,
  setBonusBlockVisibility,
  splitColumnsByVisibility,
} from '../../../utils/exportColumnOrder'
import { ExportBonusColumnGroup } from './ExportBonusColumnGroup'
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
const rowClass =
  'flex items-center gap-3 px-4 py-2.5 text-sm text-(--color-text-primary)'
const zoneTitleClass = 'mb-1 text-xs font-medium text-(--color-text-secondary)'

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
    isBonusId(id)
      ? (labelById.get(id) ?? id)
      : (getSystemExportColumnDef(id)?.header ?? id)

  const defaultOrder = useMemo(
    () => createDefaultExportConfig(bonusColumns).columns.map((c) => c.id),
    [bonusColumns],
  )

  const { visible, hidden } = splitColumnsByVisibility(watched)
  const block = getBonusBlockRange(watched)
  const bonusEntries = getBonusBlockEntries(watched)
  const shownBonuses = bonusEntries.filter((b) => b.visible).length
  const anyBonusVisible = shownBonuses > 0
  const allBonusesHidden = bonusEntries.length > 0 && shownBonuses === 0
  const hiddenNonBonusCount = hidden.filter((c) => !isBonusId(c.id)).length
  const hasHiddenContent = hiddenNonBonusCount > 0 || allBonusesHidden

  const total = FIXED_EXPORT_COLUMNS.length + watched.length
  const shown = FIXED_EXPORT_COLUMNS.length + visible.length
  const isOriginalOrder =
    watched.length === defaultOrder.length &&
    watched.every((c, i) => c.id === defaultOrder[i])
  const summary = `${shown} מוצגות מתוך ${total} - ${
    isOriginalOrder ? 'בסדר המקורי' : 'בסדר מותאם'
  }`

  const setAllVisible = (visibleAll: boolean) => {
    replace(watched.map((c) => ({ id: c.id, visible: visibleAll })))
  }

  const handleMove = (index: number, direction: 'up' | 'down') => {
    const target = getMoveTarget(watched, index, direction)
    if (target == null) return
    move(index, target)
  }

  const handleMoveBlock = (direction: 'up' | 'down') => {
    const target = getBonusBlockMoveTarget(watched, direction)
    if (target == null) return
    move(target.from, target.to)
  }

  const handleMoveBonus = (index: number, direction: 'up' | 'down') => {
    const target = getMoveTargetWithinBonusBlock(watched, index, direction)
    if (target == null) return
    move(index, target)
  }

  const handleMasterChange = (next: boolean) => {
    replace(setBonusBlockVisibility(watched, next))
  }

  const getFieldKey = (index: number) => fields[index]._key

  const bonusGroup = (showMoveButtons: boolean) => {
    if (!block) return null
    return (
      <li key="bonus-group" className="p-2">
        <ExportBonusColumnGroup
          bonuses={bonusEntries}
          columns={watched}
          getFieldKey={getFieldKey}
          register={register}
          labelOf={labelOf}
          showMoveButtons={showMoveButtons}
          onMasterChange={handleMasterChange}
          onMoveBlock={handleMoveBlock}
          onMoveBonus={handleMoveBonus}
        />
      </li>
    )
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

        <div className="flex flex-col gap-3">
          <div>
            <p className={zoneTitleClass}>מוצגות בקובץ</p>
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

              {watched.map((col, index) => {
                if (isBonusId(col.id)) {
                  if (block && index === block.start && anyBonusVisible) {
                    return bonusGroup(true)
                  }
                  return null
                }
                if (!col.visible) return null

                const label = labelOf(col.id)
                const upTarget = getMoveTarget(watched, index, 'up')
                const downTarget = getMoveTarget(watched, index, 'down')
                return (
                  <li key={fields[index]._key} className={rowClass}>
                    <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
                      <input
                        type="checkbox"
                        className="h-4 w-4 shrink-0 rounded border-(--color-border)"
                        {...register(`columns.${index}.visible` as const)}
                      />
                      <span className="truncate font-medium">{label}</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => handleMove(index, 'up')}
                      disabled={upTarget == null}
                      aria-label={`הזז את ${label} מעלה`}
                      className={moveBtn}
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMove(index, 'down')}
                      disabled={downTarget == null}
                      aria-label={`הזז את ${label} מטה`}
                      className={moveBtn}
                    >
                      <ArrowDown className="h-4 w-4" />
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>

          <div>
            <p className={zoneTitleClass}>מוסתרות</p>
            {!hasHiddenContent ? (
              <p className="px-1 py-2 text-sm text-(--color-text-muted)">אין עמודות מוסתרות</p>
            ) : (
              <ul className="divide-y divide-(--color-border) rounded-lg border border-(--color-border)">
                {watched.map((col, index) => {
                  if (isBonusId(col.id)) {
                    if (block && index === block.start && allBonusesHidden) {
                      return bonusGroup(false)
                    }
                    return null
                  }
                  if (col.visible) return null

                  const label = labelOf(col.id)
                  return (
                    <li key={fields[index]._key} className={rowClass}>
                      <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
                        <input
                          type="checkbox"
                          className="h-4 w-4 shrink-0 rounded border-(--color-border)"
                          {...register(`columns.${index}.visible` as const)}
                        />
                        <span className="truncate font-medium">{label}</span>
                      </label>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </div>
      </div>
    </AccordionItem>
  )
}
