import { Pencil, Shield } from 'lucide-react'
import type { SederPolicy } from '../../types/seder.type'

type SederPolicyCardProps = {
  policy: SederPolicy | null
  onEdit: () => void
}

export function SederPolicyCard({ policy, onEdit }: SederPolicyCardProps) {
  return (
    <section className="rounded-xl border border-(--color-border) bg-(--color-bg-surface) p-5 shadow-sm">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Shield size={16} className="text-(--color-primary)" />
          <h2 className="font-semibold text-(--color-text-primary)">מדיניות טלפון</h2>
        </div>
        <button
          type="button"
          onClick={onEdit}
          className="inline-flex items-center gap-2 rounded-lg border border-(--color-border) bg-(--color-bg-surface) px-3 py-1.5 text-sm text-(--color-text-secondary) transition hover:bg-(--color-primary-soft)"
        >
          <Pencil size={13} />
          {policy ? 'עריכת מדיניות' : 'הגדרת מדיניות'}
        </button>
      </div>

      {policy ? (
        <div className="grid gap-0 divide-y divide-(--color-border) rounded-xl border border-(--color-border) bg-(--color-bg-app)">
          <div className="flex justify-between px-4 py-3 text-sm">
            <span className="text-(--color-text-muted)">חלון טלפון לפני הסדר</span>
            <span className="tabular-nums font-medium text-(--color-text-primary)">
              {policy.phone_window_before_minutes} דק׳
            </span>
          </div>
          <div className="flex justify-between px-4 py-3 text-sm">
            <span className="text-(--color-text-muted)">חלון טלפון אחרי הסדר</span>
            <span className="tabular-nums font-medium text-(--color-text-primary)">
              {policy.phone_window_after_minutes} דק׳
            </span>
          </div>
          <div className="flex justify-between px-4 py-3 text-sm">
            <span className="text-(--color-text-muted)">סטטוס מדיניות</span>
            <span
              className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                policy.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
              }`}
            >
              {policy.is_active ? 'פעיל' : 'לא פעיל'}
            </span>
          </div>
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-(--color-border) bg-(--color-bg-app) p-5 text-center text-sm text-(--color-text-muted)">
          לא הוגדרה מדיניות לסדר זה.
        </p>
      )}
    </section>
  )
}
