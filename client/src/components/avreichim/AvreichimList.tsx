import { DataTable } from "../ag-grid-table/DataTable";
import { AVREICH_COLUMN_DEFS } from "../../constants/avreichColumns";
import type { Avreich } from "../../types/avreich.type";
import { useNavigate } from "react-router-dom";

type AvreichimListProps = {
  data: Avreich[];
  stickyTopOffset: number;
  onDelete: (id: number, name: string) => void;
};

export function AvreichimList({ data, stickyTopOffset, onDelete }: AvreichimListProps) {
  const navigate = useNavigate()
  return (
    <DataTable<Avreich>
      rowData={data}
      columnDefs={AVREICH_COLUMN_DEFS}
      stickyTopOffset={stickyTopOffset}
      actions={{
        onView: (row) => {
            navigate(`/avreichim/${row.id}`)
        },
        onEdit: (row) => {
          alert(
            `עריכה לאברך מזהה ${row.id}. כאן ניתן יהיה לעדכן את פרטי האברך.`,
          );
        },
        onDelete: (row) => {
          onDelete(row.id, `${row.first_name} ${row.last_name}`)
        },
      }}
    />
  );
}
