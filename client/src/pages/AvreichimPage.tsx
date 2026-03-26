import { useAvreichimQuery } from "../react-query/avreichim/useAvreichimQuery";
import { useCreateAvreichMutation } from "../react-query/avreichim/useCreateAvreichMutation";
import { useDeleteAvreichMutation } from "../react-query/avreichim/useDeleteAvreichMutation";
import { useModalState } from "../hooks/useModalState";
import { AvreichFormModal } from "../components/avreichim/AvreichFormModal";
import Avreichim from "../components/avreichim/Avreichim";
import { ApiError } from "../api/apiError";
import type { CreateAvreichPayload } from "../types/avreich.type";

type AvreichimModal = { type: "add" };

export function AvreichimPage() {
  const { data, isLoading, isError, error } = useAvreichimQuery();
  const createMutation = useCreateAvreichMutation();
  const deleteMutation = useDeleteAvreichMutation();
  const { modal, open, close } = useModalState<AvreichimModal>();

  const handleCreateAvreich = async (payload: CreateAvreichPayload) => {
    await createMutation.mutateAsync(payload);
    close();
  };

  const handleDeleteAvreich = async (id: number, name: string) => {
    if (!window.confirm(`האם למחוק את ${name}?`)) return;
    try {
      await deleteMutation.mutateAsync(id);
    } catch (error) {
      const message =
        error instanceof ApiError ? error.message : "שגיאה לא צפויה, נסה שוב";
      window.alert(message);
    }
  };

  return (
    <>
      <Avreichim
        data={data}
        isLoading={isLoading}
        isError={isError}
        error={error}
        onAddClick={() => open({ type: "add" })}
        onDelete={handleDeleteAvreich}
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
    </>
  );
}
