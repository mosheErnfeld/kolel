import { useEffect, useMemo, useRef } from 'react'
import {
  useFieldArray,
  useWatch,
  type Control,
  type UseFormRegister,
} from 'react-hook-form'
import { ArrowUp, ArrowDown, Lock } from 'lucide-react'
import { ExportGroupSection } from './ExportGroupSection'
import { moveBtn } from './exportPanelStyles'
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

const rowClass = 'flex items-center gap-3 px-4 py-2.5 text-sm text-(--color-text-primary)'
const zoneTitleClass = 'mb-1 block text-xs font-medium text-(--color-text-secondary)'

export function ExportColumnList({ control, register, bonusColumns }: Props) {
  const { fields, move, replace } = useFieldArray({
    control,
    name: 'columns',
    keyName: '_key',
  })
  const watchedRaw = useWatch({ control, name: 'columns' })
  const watched = useMemo(() => watchedRaw ?? [], [watchedRaw])

  const checkboxRefs = useRef(new Map<ExportColumnId, HTMLInputElement>())
  const pendingFocusIdRef = useRef<ExportColumnId | null>(null)

  const labelById = useMemo(() => {
    const map = new Map<string, string>()
    for (const def of buildBonusColumnDefs(bonusColumns)) map.set(def.id, def.header)
    return map
  }, [bonusColumns])

  const labelOf = (id: ExportColumnId): string =>
    isBonusId(id)
      ? (labelById.get(id) ?? id)
      : (getSystemExportColumnDef(id)?.header ?? id)

  const defaultColumns = useMemo(
    () => createDefaultExportConfig(bonusColumns).columns,
    [bonusColumns],
  )

  // סימון תיבה מעביר את השורה בין שני האזורים, וריאקט מרנדר תיבה חדשה במקומה.
  // ה-effect מחזיר את ה-focus לתיבה של אותה עמודה אחרי שה-ref החדש הוצמד.
  useEffect(() => {
    const id = pendingFocusIdRef.current
    if (!id) return
    pendingFocusIdRef.current = null
    checkboxRefs.current.get(id)?.focus()
  }, [watched])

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
    watched.length === defaultColumns.length &&
    watched.every((c, i) => c.id === defaultColumns[i].id)
  const summary = `${shown} מוצגות מתוך ${total} - ${
    isOriginalOrder ? 'בסדר המקורי' : 'בסדר מותאם'
  }`

  const allVisible = watched.length > 0 && watched.every((c) => c.visible)
  const allHidden = watched.length > 0 && watched.every((c) => !c.visible)
  const isDefaultConfig =
    watched.length === defaultColumns.length &&
    watched.every((c, i) => c.id === defaultColumns[i].id && c.visible === defaultColumns[i].visible)

  const setAllVisible = (visibleAll: boolean) => {
    replace(watched.map((c) => ({ id: c.id, visible: visibleAll })))
  }

  const resetToDefault = () => {
    replace(defaultColumns)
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

  const setCheckboxRef = (id: ExportColumnId, el: HTMLInputElement | null) => {
    if (el) checkboxRefs.current.set(id, el)
    else checkboxRefs.current.delete(id)
  }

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
    <ExportGroupSection
      title="עמודות"
      summary={summary}
      actions={[
        { label: 'בחר הכל', onClick: () => setAllVisible(true), disabled: allVisible },
        { label: 'נקה', onClick: () => setAllVisible(false), disabled: allHidden },
        { label: 'ברירת מחדל', onClick: resetToDefault, disabled: isDefaultConfig },
      ]}
    >
      <fieldset className="min-w-0">
        <legend className={zoneTitleClass}>מוצגות בקובץ</legend>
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
            const { ref: registerRef, onChange, ...rest } = register(
              `columns.${index}.visible` as const,
            )
            return (
              <li key={fields[index]._key} className={rowClass}>
                <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
                  <input
                    type="checkbox"
                    className="h-4 w-4 shrink-0 rounded border-(--color-border)"
                    {...rest}
                    ref={(el) => {
                      registerRef(el)
                      setCheckboxRef(col.id, el)
                    }}
                    onChange={(e) => {
                      pendingFocusIdRef.current = col.id
                      onChange(e)
                    }}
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
      </fieldset>

      <fieldset className="min-w-0">
        <legend className={zoneTitleClass}>מוסתרות</legend>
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
              const { ref: registerRef, onChange, ...rest } = register(
                `columns.${index}.visible` as const,
              )
              return (
                <li key={fields[index]._key} className={rowClass}>
                  <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
                    <input
                      type="checkbox"
                      className="h-4 w-4 shrink-0 rounded border-(--color-border)"
                      {...rest}
                      ref={(el) => {
                        registerRef(el)
                        setCheckboxRef(col.id, el)
                      }}
                      onChange={(e) => {
                        pendingFocusIdRef.current = col.id
                        onChange(e)
                      }}
                    />
                    <span className="truncate font-medium">{label}</span>
                  </label>
                </li>
              )
            })}
          </ul>
        )}
      </fieldset>
    </ExportGroupSection>
  )
}
