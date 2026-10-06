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
import type { PatternDays } from "../types/calendar.type";
import { ACTIVITY_DAYS_COPY } from "../constants/activityDaysCopy";

type SederDetailModal =
  | { type: "editSeder" }
  | { type: "editPolicy" }
  | { type: "assignAvreich" }
  | { type: "unassignAvreich"; avreich: SederLinkedAvreich }
  | { type: "editAssignment"; avreich: SederLinkedAvreich }
  | { type: "reactivateAvreich"; avreich: SederLinkedAvreich }
  | { type: "activityDays"; days?: PatternDays }
  | { type: "activityDaysConfirm"; days: PatternDays };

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
    describeChange,
    save: saveActivityDays,
    isSaving: isSavingActivityDays,
    saveError: activityDaysSaveError,
    resetErrors: resetActivityDaysErrors,
  } = useSederActivityDays(sederId, seder?.start_time);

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

  const handleActivityDaysConfirm = async () => {
    if (modal?.type !== "activityDaysConfirm") return;
    if (await saveActivityDays(modal.days)) close();
  };

  const handleActivityDaysBack = () => {
    if (modal?.type !== "activityDaysConfirm") return;
    resetActivityDaysErrors();
    open({ type: "activityDays", days: modal.days });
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
        onEditDays={() => open({ type: "activityDays" })}
      />

      {modal?.type === "activityDays" && seder && (
        <SederActivityDaysModal
          isOpen
          onClose={close}
          sederName={seder.name}
          currentDays={activityDays.currentDays}
          initialDays={modal.days ?? activityDays.currentDays}
          describeChange={describeChange}
          onRequestConfirm={(days) => open({ type: "activityDaysConfirm", days })}
        />
      )}

      {modal?.type === "activityDaysConfirm" && (
        <ConfirmDialog
          isOpen
          variant="primary"
          title={ACTIVITY_DAYS_COPY.confirm.title}
          confirmLabel={ACTIVITY_DAYS_COPY.confirm.confirm}
          cancelLabel={ACTIVITY_DAYS_COPY.confirm.back}
          onClose={handleActivityDaysBack}
          onConfirm={handleActivityDaysConfirm}
          isLoading={isSavingActivityDays}
          error={activityDaysSaveError}
          message={
            <div className="flex flex-col gap-1">
              {describeChange(modal.days).lines.map((line) => (
                <p key={line}>{line}</p>
              ))}
              <p className="text-xs text-(--color-text-muted)">{ACTIVITY_DAYS_COPY.confirm.attendanceNote}</p>
            </div>
          }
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
