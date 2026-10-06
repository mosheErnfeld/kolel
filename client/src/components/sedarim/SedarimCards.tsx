import { Link } from 'react-router-dom'
import { CalendarDays, Clock, Users, Pencil, Trash2 } from 'lucide-react'
import type { SederDaysMap } from '../../types/calendar.type'
import type { SederSummary } from '../../types/seder.type'
import { formatPatternDaysLabel } from '../../utils/calendarHelpers'
import { formatHM } from '../../utils/time'

type SedarimCardsProps = {
  data: SederSummary[]
  daysBySeder: SederDaysMap | undefined
  onEdit: (seder: SederSummary) => void
  onDelete: (seder: SederSummary) => void
}

export function SedarimCards({ data, daysBySeder, onEdit, onDelete }: SedarimCardsProps) {
  if (data.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-(--color-border) bg-(--color-bg-app) p-10 text-center">
        <p className="text-(--color-text-secondary)">אין סדרים במערכת.</p>
      </div>
    )
  }

  return (
    <ul className="grid list-none gap-5 p-0 sm:grid-cols-2 xl:grid-cols-3">
      {data.map((seder) => {
        const days = daysBySeder?.get(seder.id)
        return (
          <li key={seder.id}>
            <Link
              to={`/sedarim/${seder.id}`}
              className="group block h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--color-primary) rounded-2xl"
            >
              <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-(--color-border) bg-(--color-bg-surface) shadow-sm transition-all duration-200 group-hover:border-(--color-primary)/40 group-hover:shadow-lg group-hover:-translate-y-0.5">
                <div className="bg-linear-to-br from-(--color-primary-soft) to-(--color-bg-surface) px-5 py-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <span className="text-lg font-semibold text-(--color-text-primary) transition group-hover:text-(--color-primary)">
                      {seder.name}
                    </span>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        seder.is_active
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {seder.is_active ? 'פעיל' : 'לא פעיל'}
                    </span>
                  </div>

                  <div className="mt-2 flex items-center gap-2 text-sm text-(--color-text-secondary)">
                    <Clock className="h-4 w-4 shrink-0 text-(--color-primary)" aria-hidden />
                    <span className="tabular-nums">
                      {formatHM(seder.start_time)} - {formatHM(seder.end_time)}
                    </span>
                  </div>

                  <div className="mt-1.5 flex min-h-5 items-center gap-2 text-sm text-(--color-text-secondary)">
                    {days ? (
                      <>
                        <CalendarDays
                          className="h-4 w-4 shrink-0 text-(--color-primary)"
                          aria-hidden
                        />
                        <span>{formatPatternDaysLabel(days)}</span>
                      </>
                    ) : null}
                  </div>

                  {seder.description ? (
                    <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-(--color-text-secondary)">
                      {seder.description}
                    </p>
                  ) : null}
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-(--color-border) px-5 py-3">
                  <div className="flex items-center gap-1.5 text-sm text-(--color-text-secondary)">
                    <Users className="h-4 w-4 text-(--color-primary)" aria-hidden />
                    <span className="tabular-nums">
                      {seder.avreichim_count} אברכים
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={(e) => { e.preventDefault(); onEdit(seder); }}
                      className="grid h-8 w-8 place-items-center rounded text-(--color-text-muted) transition hover:bg-(--color-primary-soft) hover:text-(--color-primary)"
                      aria-label="עריכה"
                    >
                      <Pencil size={15} strokeWidth={2} />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => { e.preventDefault(); onDelete(seder); }}
                      className="grid h-8 w-8 place-items-center rounded text-(--color-text-muted) transition hover:bg-(--color-danger-bg) hover:text-(--color-danger-text)"
                      aria-label="מחיקה"
                    >
                      <Trash2 size={15} strokeWidth={2} />
                    </button>
                  </div>
                </div>
              </article>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
