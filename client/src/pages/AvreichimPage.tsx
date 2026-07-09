import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  avreichimQueries,
  useBulkCreateAvreichimMutation,
  useCancelActivationMutation,
  useCancelDeactivationMutation,
  useCreateAvreichMutation,
  useDeactivateAvreichMutation,
  useReactivateAvreichMutation,
  useUpdateAvreichMutation,
} from '../react-query/avreichim'
import { useModalState } from "../hooks/useModalState";
import { AvreichFormModal } from "../components/avreichim/AvreichFormModal";
import { AvreichDeactivateModal } from "../components/avreichim/AvreichDeactivateModal";
import { AvreichReactivateModal } from "../components/avreichim/AvreichReactivateModal";
import { ExcelImportModal } from "../components/excel-import/ExcelImportModal";
import Avreichim from "../components/avreichim/Avreichim";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { AVREICH_IMPORT_FIELDS } from "../constants/avreichImportFields";
import { formatDateHe, todayISO } from "../utils/time";
import { formatFullName } from "../utils/name";
import type { Avreich, CreateAvreichPayload } from "../types/avreich.type";

type AvreichimModal =
  | { type: "add" }
  | { type: "edit"; avreich: Avreich }
  | { type: "import" }
  | { type: "deactivate"; avreich: Avreich }
  | { type: "reactivate"; avreich: Avreich }
  | { type: "cancelDeactivate"; avreich: Avreich }
  | { type: "cancelActivate"; avreich: Avreich };

export function AvreichimPage() {
  const [includeInactive, setIncludeInactive] = useState(false);
  const { data, isLoading, isError, error } = useQuery(avreichimQueries.list(includeInactive))
  const createMutation = useCreateAvreichMutation();
  const updateMutation = useUpdateAvreichMutation();
  const deactivateMutation = useDeactivateAvreichMutation();
  const reactivateMutation = useReactivateAvreichMutation();
  const cancelDeactivationMutation = useCancelDeactivationMutation();
  const cancelActivationMutation = useCancelActivationMutation();
  const bulkImportMutation = useBulkCreateAvreichimMutation();
  const { modal, open, close } = useModalState<AvreichimModal>();

  const trimPayload = (payload: CreateAvreichPayload): CreateAvreichPayload => ({
    personal_code: payload.personal_code.trim(),
    first_name: payload.first_name.trim(),
    last_name: payload.last_name.trim(),
    id_number: payload.id_number.trim(),
    phone: payload.phone?.trim() ?? '',
    phone_2: payload.phone_2?.trim() ?? '',
    email: payload.email?.trim() ?? '',
    city: payload.city?.trim() ?? '',
    street: payload.street?.trim() ?? '',
    house_number: payload.house_number?.trim() ?? '',
    note: payload.note?.trim() || undefined,
  });

  const handleCreateAvreich = async (payload: CreateAvreichPayload) => {
    await createMutation.mutateAsync(trimPayload(payload));
    close();
  };

  const handleUpdateAvreich = async (payload: CreateAvreichPayload) => {
    if (modal?.type !== 'edit') return;
    await updateMutation.mutateAsync({ id: modal.avreich.id, payload: trimPayload(payload) });
    close();
  };

  const handleCloseDeactivate = () => {
    close();
    deactivateMutation.reset();
  };

  const handleDeactivate = async (deactivatedAt: string) => {
    if (modal?.type !== 'deactivate') return;
    const payload = deactivatedAt === todayISO() ? undefined : { deactivated_at: deactivatedAt };
    await deactivateMutation.mutateAsync({ id: modal.avreich.id, payload });
    handleCloseDeactivate();
  };

  const handleCloseReactivate = () => {
    close();
    reactivateMutation.reset();
  };

  const handleReactivate = async (validFrom: string) => {
    if (modal?.type !== 'reactivate') return;
    const payload = validFrom === todayISO() ? undefined : { valid_from: validFrom };
    await reactivateMutation.mutateAsync({ id: modal.avreich.id, payload });
    handleCloseReactivate();
  };

  const handleCloseCancelDeactivate = () => {
    close();
    cancelDeactivationMutation.reset();
  };

  const handleCancelDeactivation = async () => {
    if (modal?.type !== 'cancelDeactivate') return;
    await cancelDeactivationMutation.mutateAsync({ id: modal.avreich.id });
    handleCloseCancelDeactivate();
  };

  const handleCloseCancelActivate = () => {
    close();
    cancelActivationMutation.reset();
  };

  const handleCancelActivation = async () => {
    if (modal?.type !== 'cancelActivate') return;
    await cancelActivationMutation.mutateAsync({ id: modal.avreich.id });
    handleCloseCancelActivate();
  };

  const handleCloseImport = () => {
    close();
    bulkImportMutation.reset();
  };

  return (
    <>
      <Avreichim
        data={data}
        isLoading={isLoading}
        isError={isError}
        error={error}
        includeInactive={includeInactive}
        onToggleInactive={() => setIncludeInactive((prev) => !prev)}
        onAddClick={() => open({ type: "add" })}
        onImportClick={() => open({ type: "import" })}
        onEdit={(row) => open({ type: "edit", avreich: row })}
        onDeactivate={(row) => open({ type: "deactivate", avreich: row })}
        onReactivate={(row) => open({ type: "reactivate", avreich: row })}
        onCancelDeactivation={(row) => open({ type: "cancelDeactivate", avreich: row })}
        onCancelActivation={(row) => open({ type: "cancelActivate", avreich: row })}
      />
      {modal?.type === "add" && (
        <AvreichFormModal
          title="הוספת אברך חדש"
          isOpen
          onClose={close}
          onSubmit={handleCreateAvreich}
          isSubmitting={createMutation.isPending}
          error={createMutation.error}
        />
      )}
      {modal?.type === "edit" && (
        <AvreichFormModal
          title="עריכת פרטי אברך"
          isOpen
          onClose={() => {
            close();
            updateMutation.reset();
          }}
          onSubmit={handleUpdateAvreich}
          isSubmitting={updateMutation.isPending}
          error={updateMutation.error}
          initialValues={modal.avreich as unknown as Partial<CreateAvreichPayload>}
          submitLabel="שמור שינויים"
        />
      )}
      {modal?.type === "deactivate" && (
        <AvreichDeactivateModal
          isOpen
          onClose={handleCloseDeactivate}
          onConfirm={handleDeactivate}
          isSubmitting={deactivateMutation.isPending}
          error={deactivateMutation.error}
          avreich={modal.avreich}
        />
      )}
      {modal?.type === "reactivate" && (
        <AvreichReactivateModal
          isOpen
          onClose={handleCloseReactivate}
          onConfirm={handleReactivate}
          isSubmitting={reactivateMutation.isPending}
          error={reactivateMutation.error}
          avreich={modal.avreich}
        />
      )}
      {modal?.type === "cancelDeactivate" && (
        <ConfirmDialog
          isOpen
          onClose={handleCloseCancelDeactivate}
          onConfirm={handleCancelDeactivation}
          title="ביטול השבתה"
          variant="primary"
          confirmLabel="בטל השבתה"
          isLoading={cancelDeactivationMutation.isPending}
          error={cancelDeactivationMutation.error}
          message={
            <>
              לבטל את ההשבתה המתוזמנת של{' '}
              <span className="font-semibold">{formatFullName(modal.avreich)}</span>
              {modal.avreich.effective_period_valid_to
                ? ` (פעיל עד ${formatDateHe(modal.avreich.effective_period_valid_to)})`
                : ''}
              ? האברך יחזור להיות פעיל ללא תאריך סיום. שימו לב: שיוכי הסדרים שנסגרו בהשבתה
              לא יחזרו אוטומטית — יש לעדכן ידנית בדף הסדר.
            </>
          }
        />
      )}
      {modal?.type === "cancelActivate" && (
        <ConfirmDialog
          isOpen
          onClose={handleCloseCancelActivate}
          onConfirm={handleCancelActivation}
          title="ביטול הפעלה עתידית"
          variant="primary"
          confirmLabel="בטל הפעלה"
          isLoading={cancelActivationMutation.isPending}
          error={cancelActivationMutation.error}
          message={
            <>
              לבטל את ההפעלה העתידית של{' '}
              <span className="font-semibold">{formatFullName(modal.avreich)}</span>
              ? התקופה העתידית שנקבעה תימחק והאברך יישאר לא-פעיל. (לשינוי התאריך: בטל
              ואז הפעל מחדש מהתאריך הנכון.)
            </>
          }
        />
      )}
      {modal?.type === "import" && (
        <ExcelImportModal<CreateAvreichPayload>
          title="יבוא אברכים מאקסל"
          isOpen
          onClose={handleCloseImport}
          fields={AVREICH_IMPORT_FIELDS}
          onImport={(rows, on_error) =>
            bulkImportMutation.mutateAsync({ avreichim: rows, on_error })
          }
          isImporting={bulkImportMutation.isPending}
          error={bulkImportMutation.error}
        />
      )}
    </>
  );
}
