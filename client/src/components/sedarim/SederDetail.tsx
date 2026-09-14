import { LoadingPage } from "../LoadingPage";
import { SederDetailHeader } from "./SederDetailHeader";
import { SederPolicyCard } from "./SederPolicyCard";
import { SederAvreichimGrid } from "./SederAvreichimGrid";
import type {
  SederDetail as SederDetailType,
  SederLinkedAvreich,
} from "../../types/seder.type";
import type { ApiError } from "../../api/apiError";
import type { SederActivityDaysView } from "../../types/calendar.type";

type SederDetailProps = {
  isLoading: boolean;
  isError: boolean;
  error: ApiError | null;
  seder: SederDetailType | undefined;
  avreichim: SederLinkedAvreich[];
  avreichimLoading: boolean;
  showHistory: boolean;
  onToggleHistory: () => void;
  onEditSeder: () => void;
  onEditPolicy: () => void;
  onAssignClick: () => void;
  onEditAssignment: (avreich: SederLinkedAvreich) => void;
  onUnassign: (avreich: SederLinkedAvreich) => void;
  onReactivate: (avreich: SederLinkedAvreich) => void;
  activityDays: SederActivityDaysView;
  onEditDays: () => void;
  onEditPending: () => void;
  onCancelPending: () => void;
};

export function SederDetail({
  isLoading,
  isError,
  error,
  seder,
  avreichim,
  avreichimLoading,
  showHistory,
  onToggleHistory,
  onEditSeder,
  onEditPolicy,
  onAssignClick,
  onEditAssignment,
  onUnassign,
  onReactivate,
  activityDays,
  onEditDays,
  onEditPending,
  onCancelPending,
}: SederDetailProps) {
  if (isLoading) {
    return <LoadingPage message="טוען סדר..." />;
  }

  if (isError || !seder) {
    return (
      <section className="rounded-xl border border-red-200 bg-red-50 p-7 text-red-700 shadow-sm">
        שגיאה בטעינת הסדר: {error?.message ?? "שגיאה לא ידועה"}
      </section>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <SederDetailHeader
        seder={seder}
        onEdit={onEditSeder}
        activityDays={activityDays}
        onEditDays={onEditDays}
        onEditPending={onEditPending}
        onCancelPending={onCancelPending}
      />
      <SederPolicyCard policy={seder.policy} onEdit={onEditPolicy} />
      <SederAvreichimGrid
        avreichim={avreichim}
        isLoading={avreichimLoading}
        showHistory={showHistory}
        onToggleHistory={onToggleHistory}
        onAssignClick={onAssignClick}
        onEditAssignment={onEditAssignment}
        onUnassign={onUnassign}
        onReactivate={onReactivate}
      />
    </div>
  );
}
