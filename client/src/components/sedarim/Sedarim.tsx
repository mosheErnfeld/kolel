import { SedarimTopContent } from './SedarimTopContent'
import { SedarimCards } from './SedarimCards'
import { LoadingPage } from '../LoadingPage'
import type { SederSummary } from '../../types/seder.type'
import type { ApiError } from '../../api/apiError'
import type { SederDaysMap } from '../../types/calendar.type'

type SedarimProps = {
  data: SederSummary[] | undefined
  isLoading: boolean
  isError: boolean
  error: ApiError | null
  daysBySeder: SederDaysMap | undefined
  onAddClick: () => void
  onEdit: (seder: SederSummary) => void
  onDelete: (seder: SederSummary) => void
}

export function Sedarim({
  data,
  isLoading,
  isError,
  error,
  daysBySeder,
  onAddClick,
  onEdit,
  onDelete,
}: SedarimProps) {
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

  return (
    <section className="flex flex-col rounded-xl border border-(--color-border) bg-(--color-bg-surface) p-7 shadow-sm">
      <SedarimTopContent onAddClick={onAddClick} />
      <SedarimCards
        data={data ?? []}
        daysBySeder={daysBySeder}
        onEdit={onEdit}
        onDelete={onDelete}
      />
    </section>
  )
}
