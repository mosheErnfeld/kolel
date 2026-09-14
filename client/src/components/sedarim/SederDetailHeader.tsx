import { Link } from "react-router-dom";
import { ChevronRight, Pencil } from "lucide-react";
import type { SederActivityDaysView } from "../../types/calendar.type";
import type { SederDetail } from "../../types/seder.type";
import { formatHM } from "../../utils/time";
import { SederActivityDaysRow } from "./activity-days/SederActivityDaysRow";

type SederDetailHeaderProps = {
  seder: SederDetail;
  onEdit: () => void;
  activityDays: SederActivityDaysView;
  onEditDays: () => void;
  onEditPending: () => void;
  onCancelPending: () => void;
};

export function SederDetailHeader({
  seder,
  onEdit,
  activityDays,
  onEditDays,
  onEditPending,
  onCancelPending,
}: SederDetailHeaderProps) {
  return (
    <div className="flex flex-col gap-4">
      <Link
        to="/sedarim"
        className="inline-flex w-fit items-center gap-1 text-sm text-(--color-text-muted) transition hover:text-(--color-text-secondary)"
      >
        <ChevronRight size={16} />
        חזרה לסדרים
      </Link>

      <div className="flex flex-col gap-2">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold text-(--color-text-primary)">
              {seder.name}
            </h1>
            <span className="text-(--color-text-muted)">·</span>
            <span className="tabular-nums text-(--color-text-secondary)">
              {formatHM(seder.start_time)} - {formatHM(seder.end_time)}
            </span>
            <span className="text-(--color-text-muted)">·</span>
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                seder.is_active
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-slate-200 text-slate-600"
              }`}
            >
              {seder.is_active ? "פעיל" : "לא פעיל"}
            </span>
          </div>
          <button
            type="button"
            onClick={onEdit}
            className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-(--color-border) bg-(--color-bg-surface) px-4 py-2 text-sm font-medium text-(--color-text-secondary) transition hover:bg-(--color-primary-soft)"
          >
            <Pencil size={14} />
            עריכת סדר
          </button>
        </div>

        <SederActivityDaysRow
          view={activityDays}
          onEditDays={onEditDays}
          onEditPending={onEditPending}
          onCancelPending={onCancelPending}
        />
      </div>

      {seder.description && (
        <p className="text-sm text-(--color-text-secondary)">
          {seder.description}
        </p>
      )}
    </div>
  );
}
