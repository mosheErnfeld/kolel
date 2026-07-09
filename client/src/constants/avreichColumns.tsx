import type { ColDef, ICellRendererParams } from "ag-grid-community";
import { Eye, Pencil, UserX, Undo2, RotateCcw, CalendarX } from "lucide-react";
import { ActionButton } from "../components/ag-grid-table/ActionButton";
import { AvreichStatusCell } from "../components/avreichim/AvreichStatusCell";
import { getAvreichStatus } from "../utils/avreichStatus";
import type { Avreich } from "../types/avreich.type";

export const AVREICH_COLUMN_DEFS: ColDef<Avreich>[] = [
  { headerName: "מזהה", field: "id" },
  { headerName: "קוד אישי", field: "personal_code" },
  { headerName: "שם משפחה", field: "last_name" },
  { headerName: "שם פרטי", field: "first_name" },
  { headerName: 'ת"ז', field: "id_number" },
  { headerName: "טלפון", field: "phone" },
  { headerName: "טלפון נוסף", field: "phone_2" },
  { headerName: "אימייל", field: "email" },
  { headerName: "עיר", field: "city" },
  { headerName: "רחוב", field: "street" },
  { headerName: "מספר בית", field: "house_number" },
  { headerName: "הערות", field: "note" },
];

type AvreichColumnHandlers = {
  onView: (row: Avreich) => void;
  onEdit: (row: Avreich) => void;
  onDeactivate: (row: Avreich) => void;
  onReactivate: (row: Avreich) => void;
  onCancelDeactivation: (row: Avreich) => void;
  onCancelActivation: (row: Avreich) => void;
};

export function buildAvreichColumns({
  onView,
  onEdit,
  onDeactivate,
  onReactivate,
  onCancelDeactivation,
  onCancelActivation,
}: AvreichColumnHandlers): ColDef<Avreich>[] {
  const statusCol: ColDef<Avreich> = {
    headerName: "סטטוס",
    width: 175,
    minWidth: 160,
    flex: 0,
    pinned: "left",
    lockPinned: true,
    suppressMovable: true,
    sortable: true,
    filter: false,
    valueGetter: (p) => (p.data ? getAvreichStatus(p.data) : ""),
    cellRenderer: AvreichStatusCell,
  };

  const actionsCol: ColDef<Avreich> = {
    headerName: "פעולות",
    width: 140,
    minWidth: 140,
    maxWidth: 140,
    pinned: "left",
    lockPinned: true,
    suppressMovable: true,
    sortable: false,
    filter: false,
    flex: 0,
    cellRenderer: (params: ICellRendererParams<Avreich>) => {
      const row = params.data;
      if (!row) return null;
      const status = getAvreichStatus(row);
      return (
        <div className="flex items-center justify-center gap-1">
          <ActionButton
            label="צפייה"
            icon={<Eye size={16} strokeWidth={2} />}
            onClick={() => onView(row)}
          />
          {status === "active" && (
            <>
              <ActionButton
                label="עריכה"
                icon={<Pencil size={16} strokeWidth={2} />}
                onClick={() => onEdit(row)}
              />
              <ActionButton
                label="השבתה"
                icon={<UserX size={16} strokeWidth={2} />}
                onClick={() => onDeactivate(row)}
                variant="danger"
              />
            </>
          )}
          {status === "ending" && (
            <ActionButton
              label="ביטול השבתה"
              icon={<RotateCcw size={16} strokeWidth={2} />}
              onClick={() => onCancelDeactivation(row)}
            />
          )}
          {status === "future" && (
            <ActionButton
              label="ביטול הפעלה"
              icon={<CalendarX size={16} strokeWidth={2} />}
              onClick={() => onCancelActivation(row)}
            />
          )}
          {status === "ended" && (
            <ActionButton
              label="הפעלה מחדש"
              icon={<Undo2 size={16} strokeWidth={2} />}
              onClick={() => onReactivate(row)}
            />
          )}
        </div>
      );
    },
  };

  return [...AVREICH_COLUMN_DEFS, statusCol, actionsCol];
}
