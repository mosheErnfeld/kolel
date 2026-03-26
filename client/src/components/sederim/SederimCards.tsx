import { Link } from 'react-router-dom'
import { Clock, Users, Shield } from 'lucide-react'
import type { SederWithDetails } from '../../types/seder.type'
import { LoadingPage } from '../LoadingPage'
import type { ApiError } from '../../api/apiError'

function formatHM(time: string): string {
  const parts = time?.split(':')
  if (!parts || parts.length < 2) return time
  return `${parts[0]}:${parts[1]}`
}

function activeLabel(isActive: number): string {
  return isActive ? 'פעיל' : 'לא פעיל'
}

type SederimCardsProps = {
  data: SederWithDetails[] | undefined
  isLoading: boolean
  isError: boolean
  error: ApiError | null
}

export function SederimCards({ data, isLoading, isError, error }: SederimCardsProps) {
  if (isLoading) {
    return <LoadingPage message="טוען סדרים..." />
  }

  if (isError) {
    return (
      <section className="rounded-xl border border-red-200 bg-red-50 p-7 text-red-700 shadow-sm">
        שגיאה בטעינת הסדרים: {error?.message ?? 'שגיאה לא ידועה'}
      </section>
    )
  }

  const list = data ?? []

  if (list.length === 0) {
    return (
      <section className="rounded-xl border border-(--color-border) bg-(--color-bg-surface) p-10 text-center shadow-sm">
        <p className="text-(--color-text-secondary)">אין סדרים במערכת.</p>
      </section>
    )
  }

  return (
    <div className="space-y-8" >
      <header className="border-b border-(--color-border) pb-4">
        <h2 className="text-xl font-semibold text-(--color-text-primary)">סדרים</h2>
        <p className="mt-1 text-sm text-(--color-text-secondary)">
          לכל סדר מוצגות שעות הפעילות, מדיניות הטלפון והאברכים המשויכים.
        </p>
      </header>

      <ul className="grid list-none gap-6 p-0 md:grid-cols-2 xl:grid-cols-3">
        {list.map((seder) => (
          <li key={seder.id}>
            <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-(--color-border) bg-(--color-bg-surface) shadow-sm transition hover:shadow-md">
              <div className="bg-linear-to-br from-(--color-primary-soft) to-(--color-bg-surface) px-5 py-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h3 className="text-lg font-semibold text-(--color-text-primary)">{seder.name}</h3>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      seder.is_active
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {activeLabel(seder.is_active)}
                  </span>
                </div>
                <div className="mt-2 flex items-center gap-2 text-sm text-(--color-text-secondary)">
                  <Clock className="h-4 w-4 shrink-0 text-(--color-primary)" aria-hidden />
                  <span>
                    {formatHM(seder.start_time)} – {formatHM(seder.end_time)}
                  </span>
                </div>
                {seder.description ? (
                  <p className="mt-2 text-sm leading-relaxed text-(--color-text-secondary)">
                    {seder.description}
                  </p>
                ) : null}
              </div>

              <div className="flex flex-1 flex-col gap-4 border-t border-(--color-border) p-5">
                <section aria-labelledby={`policy-${seder.id}`}>
                  <div className="mb-2 flex items-center gap-2 text-sm font-medium text-(--color-text-primary)">
                    <Shield className="h-4 w-4 text-(--color-primary)" aria-hidden />
                    <h4 id={`policy-${seder.id}`}>הגדרות מדיניות</h4>
                  </div>
                  {seder.policy ? (
                    <div className="grid gap-2 rounded-xl bg-(--color-bg-app) p-3 text-sm">
                      <div className="flex justify-between gap-3 border-b border-(--color-border) pb-2 last:border-0 last:pb-0">
                        <span className="text-(--color-text-muted)">חלון טלפון לפני</span>
                        <span className="font-medium tabular-nums text-(--color-text-primary)">
                          {seder.policy.phone_window_before_minutes} דק׳
                        </span>
                      </div>
                      <div className="flex justify-between gap-3 border-b border-(--color-border) pb-2 last:border-0 last:pb-0">
                        <span className="text-(--color-text-muted)">חלון טלפון אחרי</span>
                        <span className="font-medium tabular-nums text-(--color-text-primary)">
                          {seder.policy.phone_window_after_minutes} דק׳
                        </span>
                      </div>
                      <div className="flex justify-between gap-3">
                        <span className="text-(--color-text-muted)">יציאה אוטומטית (אחרי סיום)</span>
                        <span className="font-medium tabular-nums text-(--color-text-primary)">
                          {seder.policy.auto_exit_offset_minutes} דק׳
                        </span>
                      </div>
                      <p className="pt-1 text-xs text-(--color-text-muted)">
                        מדיניות: {activeLabel(seder.policy.is_active)}
                      </p>
                    </div>
                  ) : (
                    <p className="rounded-xl bg-(--color-bg-app) p-3 text-sm text-(--color-text-muted)">
                      לא הוגדרה מדיניות לסדר זה.
                    </p>
                  )}
                </section>

                <section className="flex min-h-0 flex-1 flex-col" aria-labelledby={`avreichim-${seder.id}`}>
                  <div className="mb-2 flex items-center gap-2 text-sm font-medium text-(--color-text-primary)">
                    <Users className="h-4 w-4 text-(--color-primary)" aria-hidden />
                    <h4 id={`avreichim-${seder.id}`}>
                      אברכים משויכים ({seder.avreichim.length})
                    </h4>
                  </div>
                  {seder.avreichim.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-(--color-border) bg-(--color-bg-app) p-4 text-center text-sm text-(--color-text-muted)">
                      אין אברכים משויכים לסדר זה.
                    </p>
                  ) : (
                    <ul className="max-h-48 space-y-1.5 overflow-y-auto rounded-xl border border-(--color-border) bg-(--color-bg-app) p-2">
                      {seder.avreichim.map((a) => (
                        <li key={a.id}>
                          <Link
                            to={`/avreichim/${a.id}`}
                            className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-sm transition hover:bg-(--color-primary-soft)"
                          >
                            <span className="min-w-0 truncate text-(--color-text-primary)">
                              {a.first_name} {a.last_name}
                            </span>
                            <span className="shrink-0 rounded-md bg-(--color-bg-surface) px-1.5 py-0.5 text-xs text-(--color-text-muted)">
                              {a.personal_code}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>
            </article>
          </li>
        ))}
      </ul>
    </div>
  )
}
