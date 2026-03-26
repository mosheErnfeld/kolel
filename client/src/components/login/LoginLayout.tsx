import type { ReactNode } from 'react'

type LoginLayoutProps = {
  title: string
  subtitle?: string
  children: ReactNode
}

export function LoginLayout({ title, subtitle, children }: LoginLayoutProps) {
  return (
    <div className="flex min-h-dvh w-full items-center justify-center p-6 md:p-8">
      <div className="w-full max-w-md rounded-xl border border-(--color-border) bg-(--color-bg-surface) p-7 shadow-sm">
        <h1 className="mb-2 text-2xl font-semibold text-(--color-text-primary)">{title}</h1>
        {subtitle && <p className="mb-4 text-sm text-(--color-text-muted)">{subtitle}</p>}
        {children}
      </div>
    </div>
  )
}

