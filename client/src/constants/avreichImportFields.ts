import { toTrimmedString } from '../lib/excel/transforms'
import type { CreateAvreichPayload } from '../types/avreich.type'
import type { ExcelFieldDefinition } from '../types/excelImport.type'

export const AVREICH_IMPORT_FIELDS: ExcelFieldDefinition<CreateAvreichPayload>[] = [
  { key: 'personal_code', label: 'קוד אישי', transform: toTrimmedString },
  { key: 'id_number', label: 'תעודת זהות', required: true, transform: toTrimmedString },
  { key: 'last_name', label: 'שם משפחה', required: true, transform: toTrimmedString },
  { key: 'first_name', label: 'שם פרטי', required: true, transform: toTrimmedString },
  { key: 'phone', label: 'טלפון', transform: toTrimmedString },
  { key: 'phone_2', label: 'טלפון נוסף', transform: toTrimmedString },
  { key: 'email', label: 'אימייל', transform: toTrimmedString },
  { key: 'city', label: 'עיר', transform: toTrimmedString },
  { key: 'street', label: 'רחוב', transform: toTrimmedString },
  { key: 'house_number', label: 'מספר בית', transform: toTrimmedString },
  { key: 'note', label: 'הערות', transform: toTrimmedString },
]
