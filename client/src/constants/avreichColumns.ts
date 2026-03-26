import type { ColDef } from "ag-grid-community";
import type { Avreich } from "../types/avreich.type";

export const AVREICH_COLUMN_DEFS: ColDef<Avreich>[] = [
  { headerName: "מזהה", field: "id" },
  { headerName: "קוד אישי", field: "personal_code" },
  { headerName: "שם פרטי", field: "first_name" },
  { headerName: "שם משפחה", field: "last_name" },
  { headerName: 'ת"ז', field: "id_number" },
  { headerName: "טלפון", field: "phone" },
  { headerName: "אימייל", field: "email" },
  { headerName: "עיר", field: "city" },
  { headerName: "רחוב", field: "street" },
  { headerName: "מספר בית", field: "house_number" },
  { headerName: "הערות", field: "note" },
];
