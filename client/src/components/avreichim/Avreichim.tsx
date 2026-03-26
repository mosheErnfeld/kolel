import { AvreichimList } from './AvreichimList'
import { AvreichimListTopContent } from './AvreichimListTopContent'
import { LoadingPage } from '../LoadingPage'
import { useStickyOffset } from '../../hooks/useStickyOffset'
import type { Avreich } from '../../types/avreich.type'
import type { ApiError } from '../../api/apiError'

type AvreichimProps = {
  data: Avreich[] | undefined;
  isLoading: boolean;
  isError: boolean;
  error: ApiError | null;
  onAddClick: () => void;
  onDelete: (id: number, name: string) => void;
}

function Avreichim({
  data,
  isLoading,
  isError,
  error,
  onAddClick,
  onDelete,
}: AvreichimProps) {
  const { ref: topRef, offset: stickyTopOffset } = useStickyOffset()

  if (isLoading) {
    return <LoadingPage message="טוען רשימת אברכים..." />
  }

  if (isError) {
    return (
      <section className="rounded-xl border border-red-200 bg-red-50 p-7 text-red-700 shadow-sm">
        שגיאה בטעינת האברכים: {error?.message ?? 'שגיאה לא ידועה'}
      </section>
    )
  }

  return (
    <section className="flex flex-1 flex-col rounded-xl border border-(--color-border) bg-(--color-bg-surface) p-7 shadow-sm">
      <div
        ref={topRef}
        className="sticky top-0 z-20 -mx-7 mb-4 border-b border-(--color-border) bg-(--color-bg-surface) px-7 pb-4 pt-1"
      >
        <AvreichimListTopContent onAddClick={onAddClick} />
      </div>
      <AvreichimList data={data ?? []} stickyTopOffset={stickyTopOffset} onDelete={onDelete} />
    </section>
  )
}

export default Avreichim
