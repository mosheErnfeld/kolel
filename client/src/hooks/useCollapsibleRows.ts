import { useCallback, useReducer } from 'react'

/**
 * Hook גנרי לניהול state של שורות מורחבות/מקופלות בטבלה.
 *
 * תומך בשני מצבים מקבילים:
 * - `expandedIds`: סט של key-ים שפתוחים פרטנית.
 * - `expandAll`: דריסה גלובלית — כשהיא true, כל ה-key-ים נחשבים פתוחים.
 *
 * כללי משחק (מבטיחים חוויה נקייה):
 * - קליק פרטני כש-`expandAll=true` → מכבה את `expandAll` ומאפס את הסט (הכל נסגר).
 *   הסיבה: כשהדריסה הגלובלית פעילה, האברך שעליו לחצנו נראה פתוח — קליק על
 *   ה-chevron שלו הוא בקשה לסגור אותו, אז סוגרים את כולם וחוזרים למצב חופשי.
 * - `toggleAll` תמיד מאפס גם את `expandedIds` — חוויה דטרמיניסטית בשני הכיוונים.
 *
 * מימוש: `useReducer` במקום הצמדה של `useState`-ים נפרדים.
 *  - state מתואם בעסקה אחת (אין race conditions או נסתרי StrictMode).
 *  - ה-callbacks (`toggle`, `toggleAll`, `collapseAll`) עם identity יציבה (deps ריקים),
 *    מה שמונע rebuild מיותר של columnDefs ב-AG Grid כשהמצב משתנה.
 *
 * @template K טיפוס המפתח (לרוב `number` ל-id ב-DB, אבל יכול להיות `string`).
 *
 * @example
 * ```tsx
 * const { isExpanded, toggle, toggleAll, expandAll } = useCollapsibleRows<number>()
 *
 * <ChevronToggle isOpen={isExpanded(row.id)} onToggle={() => toggle(row.id)} />
 * <button onClick={toggleAll}>{expandAll ? 'סגור הכל' : 'פתח הכל'}</button>
 * ```
 */
type CollapsibleState<K> = { expandAll: boolean; expandedIds: Set<K> }
type CollapsibleAction<K> =
  | { type: 'toggle'; key: K }
  | { type: 'toggleAll' }
  | { type: 'collapseAll' }

function collapsibleReducer<K>(
  state: CollapsibleState<K>,
  action: CollapsibleAction<K>,
): CollapsibleState<K> {
  switch (action.type) {
    case 'toggle': {
      if (state.expandAll) {
        return { expandAll: false, expandedIds: new Set() }
      }
      const next = new Set(state.expandedIds)
      if (next.has(action.key)) next.delete(action.key)
      else next.add(action.key)
      return { expandAll: false, expandedIds: next }
    }
    case 'toggleAll':
      return { expandAll: !state.expandAll, expandedIds: new Set() }
    case 'collapseAll':
      return { expandAll: false, expandedIds: new Set() }
  }
}

export function useCollapsibleRows<K = number>() {
  const [state, dispatch] = useReducer(
    collapsibleReducer as (
      state: CollapsibleState<K>,
      action: CollapsibleAction<K>,
    ) => CollapsibleState<K>,
    { expandAll: false, expandedIds: new Set<K>() },
  )

  const toggle = useCallback((key: K) => dispatch({ type: 'toggle', key }), [])
  const toggleAll = useCallback(() => dispatch({ type: 'toggleAll' }), [])
  const collapseAll = useCallback(() => dispatch({ type: 'collapseAll' }), [])

  const isExpanded = useCallback(
    (key: K) => state.expandAll || state.expandedIds.has(key),
    [state.expandAll, state.expandedIds],
  )

  return {
    /** האם השורה פתוחה (פרטני או דרך expandAll). */
    isExpanded,
    /** מחליף state פרטני; כש-expandAll פעיל — מכבה אותו ומאפס. */
    toggle,
    /** מחליף state גלובלי; תמיד מאפס גם expandedIds. */
    toggleAll,
    /** סגירה מוחלטת — שימושי בעיקר אחרי mutation/דף חדש. */
    collapseAll,
    /** האם expandAll הוא true עכשיו (לעדכון תווית כפתור). */
    expandAll: state.expandAll,
    /** כמות שורות פתוחות כרגע. במצב expandAll מוחזר Infinity. */
    expandedCount: state.expandAll ? Infinity : state.expandedIds.size,
  }
}
