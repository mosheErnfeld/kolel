import type { ExportColumnConfig, ExportColumnId } from '../types/attendance.type'

export type IndexedColumn = { index: number; id: ExportColumnId; visible: boolean }

export function isBonusId(id: ExportColumnId): boolean {
  return id.startsWith('bonus:')
}

export function splitColumnsByVisibility(
  columns: ExportColumnConfig[],
): { visible: IndexedColumn[]; hidden: IndexedColumn[] } {
  const visible: IndexedColumn[] = []
  const hidden: IndexedColumn[] = []
  columns.forEach((col, index) => {
    const entry: IndexedColumn = { index, id: col.id, visible: col.visible }
    if (col.visible) visible.push(entry)
    else hidden.push(entry)
  })
  return { visible, hidden }
}

export function getBonusBlockRange(
  columns: ExportColumnConfig[],
): { start: number; end: number } | null {
  let start = -1
  let end = -1
  for (let i = 0; i < columns.length; i++) {
    if (isBonusId(columns[i].id)) {
      if (start === -1) start = i
      end = i
    }
  }
  if (start === -1) return null
  return { start, end }
}

export function getBonusBlockEntries(columns: ExportColumnConfig[]): IndexedColumn[] {
  const block = getBonusBlockRange(columns)
  if (!block) return []
  const entries: IndexedColumn[] = []
  for (let i = block.start; i <= block.end; i++) {
    entries.push({ index: i, id: columns[i].id, visible: columns[i].visible })
  }
  return entries
}

export function setBonusBlockVisibility(
  columns: ExportColumnConfig[],
  visible: boolean,
): ExportColumnConfig[] {
  const block = getBonusBlockRange(columns)
  return columns.map((col, i) => ({
    id: col.id,
    visible: block && i >= block.start && i <= block.end ? visible : col.visible,
  }))
}

export function getMoveTarget(
  columns: ExportColumnConfig[],
  index: number,
  direction: 'up' | 'down',
): number | null {
  let target: number | null = null
  if (direction === 'up') {
    for (let i = index - 1; i >= 0; i--) {
      if (columns[i].visible) {
        target = i
        break
      }
    }
  } else {
    for (let i = index + 1; i < columns.length; i++) {
      if (columns[i].visible) {
        target = i
        break
      }
    }
  }
  if (target == null) return null

  const block = getBonusBlockRange(columns)
  if (block && target >= block.start && target <= block.end) {
    return direction === 'up' ? block.start : block.end
  }
  return target
}

export function getBonusBlockMoveTarget(
  columns: ExportColumnConfig[],
  direction: 'up' | 'down',
): { from: number; to: number } | null {
  const block = getBonusBlockRange(columns)
  if (!block) return null

  if (direction === 'up') {
    for (let i = block.start - 1; i >= 0; i--) {
      if (columns[i].visible && !isBonusId(columns[i].id)) {
        return { from: i, to: block.end }
      }
    }
    return null
  }

  for (let i = block.end + 1; i < columns.length; i++) {
    if (columns[i].visible && !isBonusId(columns[i].id)) {
      return { from: i, to: block.start }
    }
  }
  return null
}

export function getMoveTargetWithinBonusBlock(
  columns: ExportColumnConfig[],
  index: number,
  direction: 'up' | 'down',
): number | null {
  const block = getBonusBlockRange(columns)
  if (!block || index < block.start || index > block.end) return null

  if (direction === 'up') {
    for (let i = index - 1; i >= block.start; i--) {
      if (columns[i].visible) return i
    }
    return null
  }

  for (let i = index + 1; i <= block.end; i++) {
    if (columns[i].visible) return i
  }
  return null
}
