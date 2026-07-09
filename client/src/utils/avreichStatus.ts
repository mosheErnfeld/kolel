import type { Avreich } from '../types/avreich.type'
import { getTemporalStatus, type TemporalStatus } from './validity'
import { todayISO } from './time'

export type AvreichStatus = TemporalStatus

/**
 * סטטוס תצוגה של אברך-בכולל — wrapper דק מעל המסווג המשותף `getTemporalStatus`,
 * מבוסס על התקופה האפקטיבית (effective_period_*). זהה לסיווג שיוך-לסדר.
 * future = הופעל לתאריך עתידי; active = פעיל פתוח; ending = "פעיל עד"; ended = לא פעיל.
 */
export function getAvreichStatus(a: Avreich, today: string = todayISO()): AvreichStatus {
  return getTemporalStatus(
    { valid_from: a.effective_period_valid_from, valid_to: a.effective_period_valid_to },
    today,
  )
}
