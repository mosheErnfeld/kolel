import { useEffect, type RefObject } from 'react'
import type { AgGridReact } from 'ag-grid-react'

type UseAgGridScrollToRowOptions = {
  /** Ref ל-AgGridReact (יוצא דרך `gridRef` של ה-DataTable). */
  gridRef: RefObject<AgGridReact | null>
  /** ה-rowId לגלילה. שינוי הערך מבצע scroll. `null` = אין פעולה. */
  targetRowId: string | null
  /**
   * סינון נוסף — מתי לחכות לפני שגוללים.
   * למשל: ממתינים שה-rowData ייטען. ברירת מחדל: true (מבצעים מיד).
   */
  enabled?: boolean
}

/**
 * Hook reusable: כשה-`targetRowId` משתנה, גולל את השורה למרכז התצוגה
 * (`ensureNodeVisible(node, 'middle')`). זהו, בלי flash.
 *
 * הסימון הוויזואלי של "מאיפה הגעתי" מטופל בנפרד דרך class-row מתמשך
 * (`row-focused-from-nav` ב-`getRowClass`), שנעלם בפעולה מודעת של המשתמש.
 *
 * דרישות:
 * - הטבלה חייבת להגדיר `getRowId` שמייצר את אותו string ID כמו `targetRowId`.
 * - ה-rowData חייב להיות טעון (אחרת `getRowNode` יחזיר null וננסה שוב כש-enabled יהפוך true).
 *
 * שימוש: כל מקום שצריך scroll-to-row (click-through בין views, notification → row,
 * חיפוש → row, וכו').
 *
 * @example
 * ```tsx
 * const gridRef = useRef<AgGridReact<MyRow>>(null)
 * useAgGridScrollToRow({
 *   gridRef,
 *   targetRowId: pendingFocus ? `${pendingFocus.id}` : null,
 *   enabled: !isLoading,
 * })
 * return <DataTable gridRef={gridRef} getRowId={(p) => `${p.data.id}`} ... />
 * ```
 */
export function useAgGridScrollToRow({
  gridRef,
  targetRowId,
  enabled = true,
}: UseAgGridScrollToRowOptions) {
  useEffect(() => {
    if (!enabled || !targetRowId) return
    const api = gridRef.current?.api
    if (!api) return
    const node = api.getRowNode(targetRowId)
    if (!node) return

    api.ensureNodeVisible(node, 'middle')
  }, [gridRef, targetRowId, enabled])
}
