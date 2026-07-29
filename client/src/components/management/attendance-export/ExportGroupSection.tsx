import type { ReactNode } from 'react'
import { AccordionItem } from '../../ui/AccordionItem'
import { actionBtn } from './exportPanelStyles'

export type ExportGroupAction = {
  label: string
  onClick: () => void
  disabled?: boolean
}

type Props = {
  title: string
  summary: string
  actions: ExportGroupAction[]
  actionsHint?: string
  children: ReactNode
}

/**
 * מעטפת אחידה לשלוש קבוצות ההגדרות בפאנל הייצוא המותאם - מקבעת מיקום, סדר
 * וסגנון של סרגל פעולות-הקבוצה כדי שלא יוגדר בנפרד בכל קבוצה.
 */
export function ExportGroupSection({ title, summary, actions, actionsHint, children }: Props) {
  return (
    <AccordionItem title={title} description={summary}>
      <div className="flex flex-col gap-3">
        {actions.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {actions.map((action) => (
              <button
                key={action.label}
                type="button"
                onClick={action.onClick}
                disabled={action.disabled}
                className={actionBtn}
              >
                {action.label}
              </button>
            ))}
          </div>
        )}
        {actionsHint && <p className="text-xs text-(--color-text-muted)">{actionsHint}</p>}
        {children}
      </div>
    </AccordionItem>
  )
}
