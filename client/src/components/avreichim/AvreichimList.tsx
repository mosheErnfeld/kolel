import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import type { RowClassParams } from "ag-grid-community";
import { DataTable } from "../ag-grid-table/DataTable";
import { buildAvreichColumns } from "../../constants/avreichColumns";
import { getAvreichStatus } from "../../utils/avreichStatus";
import type { Avreich } from "../../types/avreich.type";

type AvreichimListProps = {
  data: Avreich[];
  onEdit: (row: Avreich) => void;
  onDeactivate: (row: Avreich) => void;
  onReactivate: (row: Avreich) => void;
  onCancelDeactivation: (row: Avreich) => void;
  onCancelActivation: (row: Avreich) => void;
};

export function AvreichimList({
  data,
  onEdit,
  onDeactivate,
  onReactivate,
  onCancelDeactivation,
  onCancelActivation,
}: AvreichimListProps) {
  const navigate = useNavigate();

  const columnDefs = useMemo(
    () =>
      buildAvreichColumns({
        onView: (row) => navigate(`/avreichim/${row.id}`),
        onEdit,
        onDeactivate,
        onReactivate,
        onCancelDeactivation,
        onCancelActivation,
      }),
    [navigate, onEdit, onDeactivate, onReactivate, onCancelDeactivation, onCancelActivation],
  );

  const getRowClass = (params: RowClassParams<Avreich>) =>
    params.data && getAvreichStatus(params.data) === "ended"
      ? "row-assignment-closed"
      : undefined;

  return (
    <DataTable<Avreich>
      rowData={data}
      columnDefs={columnDefs}
      fillParent
      getRowClass={getRowClass}
      getRowId={(params) => String(params.data.id)}
    />
  );
}
