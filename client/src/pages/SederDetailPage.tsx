import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  sedarimQueries,
  useUpdateSederMutation,
  useUpdateSederPolicyMutation,
  useAssignAvreichMutation,
  useUnassignAvreichMutation,
  useUpdateAssignmentMutation,
  useReactivateAssignmentMutation,
} from '../react-query/sedarim'
import { avreichimQueries } from '../react-query/avreichim'
import { getTemporalStatus } from "../utils/validity";
import { todayISO } from "../utils/time";
import { useModalState } from "../hooks/useModalState";
import { useSederActivityDays } from "../hooks/useSederActivityDays";
import { SederDetail } from "../components/sedarim/SederDetail";
import { SederActivityDaysModal } from "../components/sedarim/activity-days/SederActivityDaysModal";
import { SederFormModal } from "../components/sedarim/SederFormModal";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { SederPolicyFormModal } from "../components/sedarim/SederPolicyFormModal";
import { AssignAvreichModal } from "../components/sedarim/AssignAvreichModal";
import { UnassignAvreichModal } from "../components/sedarim/UnassignAvreichModal";
import { EditAssignmentModal } from "../components/sedarim/EditAssignmentModal";
import { ReactivateAvreichModal } from "../components/sedarim/ReactivateAvreichModal";
import type {
  CreateSederPayload,
  UpsertSederPolicyPayload,
  SederLinkedAvreich,
  UpdateAssignmentPayload,
} from "../types/seder.type";
import type { SederPatternRow } from "../types/calendar.type";
import { ACTIVITY_DAYS_COPY } from "../constants/activityDaysCopy";
import { formatCancelPendingBody } from "../utils/activityDaysHelpers";
import { toPatternDays } from "../utils/calendarHelpers";

type SederDetailModal =
  | { type: "editSeder" }
  | { type: "editPolicy" }
  | { type: "assignAvreich" }
  | { type: "unassignAvreich"; avreich: SederLinkedAvreich }
  | { type: "editAssignment"; avreich: SederLinkedAvreich }
  | { type: "reactivateAvreich"; avreich: SederLinkedAvreich }
  | { type: "activityDaysCreate" }
  | { type: "activityDaysEditPending"; row: SederPatternRow }
  | { type: "activityDaysCancelPending"; row: SederPatternRow };

export function SederDetailPage() {
  const { id } = useParams<{ id: string }>();
  const sederId = Number(id);
  const [showHistory, setShowHistory] = useState(false);

  const {
    data: seder,
    isLoading: sederLoading,
    isError: sederError,
    error: sederErrorData,
  } = useQuery(sedarimQueries.detail(sederId))

  const { data: avreichim = [], isLoading: avreichimLoading } =
    useQuery(sedarimQueries.avreichim(sederId, showHistory))

  const updateSederMutation = useUpdateSederMutation();
  const updatePolicyMutation = useUpdateSederPolicyMutation();

  const assignMutation = useAssignAvreichMutation();
  const unassignMutation = useUnassignAvreichMutation();
  const updateAssignmentMutation = useUpdateAssignmentMutation();
  const reactivateMutation = useReactivateAssignmentMutation();

  const { modal, open, close } = useModalState<SederDetailModal>();
  const {
    view: activityDays,
    pendingRow,
    saveDays,
    cancelPending,
    isSaving,
    saveError,
    isCanceling,
    cancelError,
    resetErrors,
  } = useSederActivityDays(sederId);

  const closeActivityDays = () => {
    resetErrors();
    close();
  };

  const { data: allAvreichim, isLoading: allAvreichimLoading } =
    useQuery(avreichimQueries.list())

  const handleEditSeder = async (payload: CreateSederPayload) => {
    await updateSederMutation.mutateAsync({
      id: sederId,
      payload: {
        name: payload.name,
        start_time: payload.start_time,
        end_time: payload.end_time,
        description: payload.description,
        is_active: payload.is_active ?? 1,
      },
    });
    close();
  };

  const handleEditPolicy = async (payload: UpsertSederPolicyPayload) => {
    await updatePolicyMutation.mutateAsync({ sederId, payload });
    close();
  };

  const handleAssign = async ({
    avreichId,
    validFrom,
  }: {
    avreichId: number;
    validFrom: string;
  }) => {
    await assignMutation.mutateAsync({
      sederId,
      payload: { avreich_id: avreichId, valid_from: validFrom },
    });
    close();
  };

  const handleUnassignClick = (avreich: SederLinkedAvreich) => {
    open({ type: "unassignAvreich", avreich });
  };

  const handleUnassignConfirm = async (avreich: SederLinkedAvreich, validTo: string) => {
    await unassignMutation.mutateAsync({ sederId, avreichId: avreich.id, validTo });
    close();
  };

  const handleEditAssignmentClick = (avreich: SederLinkedAvreich) => {
    open({ type: "editAssignment", avreich });
  };

  const handleEditAssignmentConfirm = async (
    avreich: SederLinkedAvreich,
    payload: UpdateAssignmentPayload,
  ) => {
    await updateAssignmentMutation.mutateAsync({
      sederId,
      assignmentId: avreich.assignment_id,
      payload,
    });
    close();
  };

  const handleReactivateClick = (avreich: SederLinkedAvreich) => {
    open({ type: "reactivateAvreich", avreich });
  };

  const handleReactivateConfirm = async (avreich: SederLinkedAvreich, validFrom: string) => {
    await reactivateMutation.mutateAsync({
      sederId,
      avreichId: avreich.id,
      payload: { valid_from: validFrom },
    });
    close();
  };

  return (
    <>
      <SederDetail
        isLoading={sederLoading}
        isError={sederError}
        error={sederErrorData}
        seder={seder}
        avreichim={avreichim}
        avreichimLoading={avreichimLoading}
        showHistory={showHistory}
        onToggleHistory={() => setShowHistory((v) => !v)}
        onEditSeder={() => open({ type: "editSeder" })}
        onEditPolicy={() => open({ type: "editPolicy" })}
        onAssignClick={() => open({ type: "assignAvreich" })}
        onEditAssignment={handleEditAssignmentClick}
        onUnassign={handleUnassignClick}
        onReactivate={handleReactivateClick}
        activityDays={activityDays}
        onEditDays={() => open({ type: "activityDaysCreate" })}
        onEditPending={() => {
          if (!pendingRow) return;
          open({ type: "activityDaysEditPending", row: pendingRow });
        }}
        onCancelPending={() => {
          if (!pendingRow) return;
          open({ type: "activityDaysCancelPending", row: pendingRow });
        }}
      />

      {(modal?.type === "activityDaysCreate" ||
        modal?.type === "activityDaysEditPending") &&
        seder && (
          <SederActivityDaysModal
            isOpen
            onClose={closeActivityDays}
            mode={
              modal.type === "activityDaysEditPending"
                ? "editPending"
                : activityDays.hasSavedPattern
                  ? "create"
                  : "firstDefinition"
            }
            sederName={seder.name}
            isSederActive={Boolean(seder.is_active)}
            currentDays={activityDays.currentDays}
            initialDays={
              modal.type === "activityDaysEditPending"
                ? toPatternDays(modal.row)
                : activityDays.currentDays
            }
            lockedEffectiveFrom={
              modal.type === "activityDaysEditPending"
                ? modal.row.effective_from
                : undefined
            }
            isSubmitting={isSaving}
            error={saveError}
            onSubmit={async ({ days, effectiveFrom }) => {
              await saveDays({
                days,
                effectiveFrom,
                pendingId:
                  modal.type === "activityDaysEditPending" ? modal.row.id : null,
              });
              closeActivityDays();
            }}
            onRequestCancelPending={
              modal.type === "activityDaysEditPending"
                ? () =>
                    open({
                      type: "activityDaysCancelPending",
                      row: modal.row,
                    })
                : undefined
            }
          />
        )}

      {modal?.type === "activityDaysCancelPending" && (
        <ConfirmDialog
          isOpen
          onClose={closeActivityDays}
          onConfirm={async () => {
            await cancelPending(modal.row.id);
            closeActivityDays();
          }}
          title={ACTIVITY_DAYS_COPY.cancelPending.title}
          message={formatCancelPendingBody(modal.row.effective_from)}
          confirmLabel={ACTIVITY_DAYS_COPY.cancelPending.confirm}
          isLoading={isCanceling}
          error={cancelError}
        />
      )}

      {modal?.type === "editSeder" && seder && (
        <SederFormModal
          title="עריכת סדר"
          isOpen
          onClose={close}
          onSubmit={handleEditSeder}
          isSubmitting={updateSederMutation.isPending}
          error={updateSederMutation.error}
          defaultValues={{
            id: seder.id,
            name: seder.name,
            start_time: seder.start_time,
            end_time: seder.end_time,
            is_active: seder.is_active,
            description: seder.description,
            avreichim_count: avreichim.length,
          }}
        />
      )}

      {modal?.type === "editPolicy" && seder && (
        <SederPolicyFormModal
          isOpen
          onClose={close}
          onSubmit={handleEditPolicy}
          isSubmitting={updatePolicyMutation.isPending}
          error={updatePolicyMutation.error}
          defaultValues={seder.policy}
        />
      )}

      {modal?.type === "assignAvreich" && (
        <AssignAvreichModal
          isOpen
          onClose={() => {
            assignMutation.reset();
            close();
          }}
          onAssign={handleAssign}
          isAssigning={assignMutation.isPending}
          assignError={assignMutation.error}
          allAvreichim={allAvreichim}
          assignedAvreichim={avreichim.filter(
            (a) =>
              getTemporalStatus({ valid_from: a.valid_from, valid_to: a.valid_to }, todayISO()) !==
              'ended',
          )}
          isLoading={allAvreichimLoading}
        />
      )}

      {modal?.type === "unassignAvreich" && seder && (
        <UnassignAvreichModal
          isOpen
          onClose={() => {
            unassignMutation.reset();
            close();
          }}
          onConfirm={(validTo) => handleUnassignConfirm(modal.avreich, validTo)}
          isSubmitting={unassignMutation.isPending}
          error={unassignMutation.error}
          avreich={modal.avreich}
          sederName={seder.name}
        />
      )}

      {modal?.type === "editAssignment" && seder && (
        <EditAssignmentModal
          isOpen
          onClose={() => {
            updateAssignmentMutation.reset();
            close();
          }}
          onConfirm={(payload) => handleEditAssignmentConfirm(modal.avreich, payload)}
          isSubmitting={updateAssignmentMutation.isPending}
          error={updateAssignmentMutation.error}
          avreich={modal.avreich}
          sederName={seder.name}
        />
      )}

      {modal?.type === "reactivateAvreich" && seder && (
        <ReactivateAvreichModal
          isOpen
          onClose={() => {
            reactivateMutation.reset();
            close();
          }}
          onConfirm={(validFrom) => handleReactivateConfirm(modal.avreich, validFrom)}
          isSubmitting={reactivateMutation.isPending}
          error={reactivateMutation.error}
          avreich={modal.avreich}
          sederName={seder.name}
        />
      )}
    </>
  );
}
