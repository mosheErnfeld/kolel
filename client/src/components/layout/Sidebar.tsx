import { NavLink } from 'react-router-dom'
import { formatFullName } from '../../utils/name'
import type { User } from '../../types/user.type'

type SidebarProps = {
  user: User | null
  onLogout: () => void
}

const navItems = [
  {
    to: '/',
    label: 'נוכחות',
  },
  {
    to: '/avreichim',
    label: 'אברכים',
  },
  {
    to: '/sedarim',
    label: 'סדרים',
  },
  {
    to: '/calendar',
    label: 'לוח שנה',
  },
  {
    to: '/management',
    label: 'ניהול',
  },
]

export function Sidebar({ user, onLogout }: SidebarProps) {
  const displayName = user ? formatFullName(user) : 'אורח'

  return (
    <aside className="flex w-full flex-col border-b border-(--color-border) bg-(--color-bg-surface) p-4 md:h-dvh md:w-64 md:border-b-0 md:border-l md:p-6 md:sticky md:top-0 md:min-h-0 md:overflow-y-auto">
      <div className="mb-5 shrink-0">
        <h2 className="text-lg font-semibold text-(--color-text-primary)">ניווט</h2>
        <p className="text-sm text-(--color-text-muted)">בחירת מסך במערכת</p>
      </div>

      <nav className="flex shrink-0 gap-2 md:min-h-0 md:flex-1 md:flex-col md:overflow-y-auto">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              [
                'inline-flex items-center rounded-lg px-3 py-2 text-sm font-medium transition',
                isActive
                  ? 'bg-(--color-primary-soft) text-(--color-primary)'
                  : 'text-(--color-text-secondary) hover:bg-(--color-primary-soft) hover:text-(--color-text-primary)',
              ].join(' ')
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="mt-4 flex shrink-0 flex-col gap-3 border-t border-(--color-border) pt-4 md:mt-auto">
        <p className="text-sm text-(--color-text-muted)">
          מחובר כ־<span className="font-medium text-(--color-text-primary)">{displayName}</span>
        </p>
        <button
          type="button"
          className="inline-flex w-full items-center justify-center rounded-full border border-(--color-border) bg-(--color-bg-surface) px-4 py-2 text-sm font-medium text-(--color-text-secondary) transition hover:bg-(--color-primary-soft) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-primary)"
          onClick={onLogout}
        >
          התנתקות
        </button>
      </div>
    </aside>
  )
}
