import { useState } from 'react'

export type TabItem = {
  id: string
  label: string
  content: React.ReactNode
}

type TabsProps = {
  tabs: TabItem[]
  defaultTab?: string
  /** מצב מבוקר: activeTab + onTabChange — אם מועברים, משתלטים על ה-state הפנימי */
  activeTab?: string
  onTabChange?: (id: string) => void
  /** רכיב נוסף שמוצג בקצה השמאלי של ה-tab bar (כפתורים/בקרי תקופה וכד׳) */
  actions?: React.ReactNode
}

export function Tabs({ tabs, defaultTab, activeTab, onTabChange, actions }: TabsProps) {
  const [internalId, setInternalId] = useState(defaultTab ?? tabs[0]?.id ?? '')

  const isControlled = activeTab !== undefined
  const activeId = isControlled ? activeTab : internalId

  const handleSelect = (id: string) => {
    if (isControlled) {
      onTabChange?.(id)
    } else {
      setInternalId(id)
    }
  }

  const activeTabItem = tabs.find((t) => t.id === activeId) ?? tabs[0]

  return (
    <div className="flex flex-col gap-0">
      {/* tab bar */}
      <div className="flex items-center justify-between gap-3 border-b border-(--color-border)">
        <div className="flex">
          {tabs.map((tab) => {
            const isActive = tab.id === activeId
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSelect(tab.id)}
                className={`px-5 py-3 text-sm font-medium transition-colors focus-visible:outline-none ${
                  isActive
                    ? 'border-b-2 border-(--color-primary) text-(--color-primary)'
                    : 'text-(--color-text-secondary) hover:text-(--color-text-primary)'
                }`}
              >
                {tab.label}
              </button>
            )
          })}
        </div>
        {actions && <div className="flex items-center gap-2 pb-1">{actions}</div>}
      </div>

      {/* tab content */}
      <div className="pt-4">{activeTabItem?.content}</div>
    </div>
  )
}
