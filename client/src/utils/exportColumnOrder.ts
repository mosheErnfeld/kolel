import type { ExportColumnConfig, ExportColumnId } from '../types/attendance.type'

export type IndexedColumn = { index: number; id: ExportColumnId; visible: boolean }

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

export function getMoveTarget(
  columns: ExportColumnConfig[],
  index: number,
  direction: 'up' | 'down',
): number | null {
  if (direction === 'up') {
    for (let i = index - 1; i >= 0; i--) {
      if (columns[i].visible) return i
    }
    return null
  }
  for (let i = index + 1; i < columns.length; i++) {
    if (columns[i].visible) return i
  }
  return null
}
