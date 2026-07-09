import { AvreichimList } from './AvreichimList'
import { AvreichimListTopContent } from './AvreichimListTopContent'
import { TableSkeleton } from '../ui/TableSkeleton'
import type { Avreich } from '../../types/avreich.type'
import type { ApiError } from '../../api/apiError'

type AvreichimProps = {
  data: Avreich[] | undefined;
  isLoading: boolean;
  isError: boolean;
  error: ApiError | null;
  includeInactive: boolean;
  onToggleInactive: () => void;
  onAddClick: () => void;
  onImportClick: () => void;
  onEdit: (row: Avreich) => void;
  onDeactivate: (row: Avreich) => void;
  onReactivate: (row: Avreich) => void;
  onCancelDeactivation: (row: Avreich) => void;
  onCancelActivation: (row: Avreich) => void;
}

function Avreichim({
  data,
  isLoading,
  isError,
  error,
  includeInactive,
  onToggleInactive,
  onAddClick,
  onImportClick,
  onEdit,
  onDeactivate,
  onReactivate,
  onCancelDeactivation,
  onCancelActivation,
}: AvreichimProps) {
  const totalCount = !isLoading ? (data?.length ?? 0) : 0

  const renderContent = () => {
    if (isLoading) {
      return (
        <TableSkeleton
          rowCount={10}
          columnCount={10}
          ariaLabel="טוען רשימת אברכים..."
          variant="flat"
        />
      )
    }

    if (isError) {
      return (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          שגיאה בטעינת האברכים: {error?.message ?? 'שגיאה לא ידועה'}
        </div>
      )
    }

    if ((data?.length ?? 0) === 0) {
      return (
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-(--color-border) bg-(--color-bg-app) p-10 text-center">
          <p className="text-(--color-text-secondary)">
            {includeInactive ? 'אין אברכים להצגה.' : 'אין אברכים פעילים.'}
          </p>
          {!includeInactive && (
            <p className="mt-2 text-sm text-(--color-text-muted)">
              נסה &quot;כולל לא פעילים&quot; או הוסף אברך חדש.
            </p>
          )}
          <button
            type="button"
            onClick={onAddClick}
            className="mt-4 inline-flex items-center justify-center rounded-lg bg-(--color-primary) px-4 py-2 text-sm font-medium text-white transition hover:bg-(--color-primary-hover)"
          >
            הוסף אברך
          </button>
        </div>
      )
    }

    return (
      <AvreichimList
        data={data ?? []}
        onEdit={onEdit}
        onDeactivate={onDeactivate}
        onReactivate={onReactivate}
        onCancelDeactivation={onCancelDeactivation}
        onCancelActivation={onCancelActivation}
      />
    )
  }

  return (
    <section className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden">
      <div className="shrink-0 border-b border-(--color-border) pb-4">
        <AvreichimListTopContent
          totalCount={totalCount}
          includeInactive={includeInactive}
          onToggleInactive={onToggleInactive}
          onAddClick={onAddClick}
          onImportClick={onImportClick}
        />
      </div>
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        {renderContent()}
      </div>
    </section>
  )
}

export default Avreichim
