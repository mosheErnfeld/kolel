import { useCallback, useState } from 'react'
import { usePairMutations } from './usePairMutations'
import { useOnesActions } from './useOnesActions'
import type { ApiError } from '../api/apiError'
import type {
  ActiveAction,
  PairFormValues,
  ReportOnesPayload,
  UpdateOnesPayload,
} from '../types/attendance.type'

type UseDrawerEditorArgs = {
  avreichId: number
  sederId: number
  date: string
  isOpen: boolean
  initialMode?: 'view' | 'add'
  /**
   * נרמול-נגיעה שקט לזוג לפני בניית-ה-payload (מקור-אמת אחד ב-Drawer, בנוי על
   * normalizeCandidate). דוחף קצה נושק-שכן שנייה פנימה. `excludeEntryId` מחריג
   * את הזוג הנערך. `exit_time` ריק נשמר ריק (כניסה פתוחה). ה-hook חף מגאומטריה.
   */
  normalizePairTimes?: (
    entryTime: string,
    exitTime: string,
    excludeEntryId?: number | null,
  ) => { entry_time: string; exit_time: string }
  /** אנלוגי ל-normalizePairTimes עבור תקופת-אונס. `excludeOnesId` מחריג את הנערך. */
  normalizeOnesTimes?: (
    absentFrom: string,
    absentTo: string,
    excludeOnesId?: number | null,
  ) => { absent_from: string; absent_to: string }
}

/** נתוני-טופס-האונס כפי ש-OnesPeriodForm פולט (add + edit חולקים צורה). */
type OnesSubmitData =
  | Pick<ReportOnesPayload, 'ones_type' | 'absent_from' | 'absent_to' | 'reason'>
  | UpdateOnesPayload

/**
 * מצב הפעולה-המיידית האחרונה על אונס (אשר/דחה/checkbox-טופס/שער-אישור) - slot
 * יחיד מזוהה לפי `onesId`. מקור-אמת אחד לשגיאת-הפעולה, מוצג תחת הכרטיס הנכון.
 */
type ImmediateState = { onesId: number | null; isPending: boolean; error: ApiError | null }
const IMMEDIATE_IDLE: ImmediateState = { onesId: null, isPending: false, error: null }

/**
 * מכונת-המצב המאוחדת של ה-drawer (single-editor invariant). מחזיקה `active`
 * יחיד מתויג-`kind` - מקור-אמת אחד לשתי משפחות-הישויות (זוגות + אונסים) -
 * ומרכיבה את שתי צנרות-המוטציה. בכל רגע פתוח לכל היותר עורך אחד: פתיחת עורך
 * חדש מאפסת את הקודם ומנקה שגיאות-מוטציה ישנות.
 *
 * החליף את usePairActions (שנמחק): צנרת-הזוג עברה ל-usePairMutations,
 * וצנרת-האונס ירדה מרמת-page (useAttendancePage) לכאן - ביטול prop-drilling.
 */
export function useDrawerEditor({
  avreichId,
  sederId,
  date,
  isOpen,
  initialMode,
  normalizePairTimes,
  normalizeOnesTimes,
}: UseDrawerEditorArgs) {
  // ה-drawer מרונדר-מותנה (mount על פתיחה, unmount על סגירה), ו-isOpen תמיד true
  // בזמן-חיים - לכן המצב-ההתחלתי נקבע ב-initializer (פתיחה עם initialMode==='add'
  // נפתחת ישר בטופס-הוספת-זוג), בלי אפקט-סנכרון וללא setState-in-effect.
  const [active, setActive] = useState<ActiveAction>(() =>
    isOpen && initialMode === 'add' ? { type: 'adding', kind: 'attendance' } : { type: 'none' },
  )

  const pair = usePairMutations()
  const ones = useOnesActions()

  // slot יחיד לפעולה-המיידית - מזוהה לפי onesId, נוקה עם כל פתיחת-עורך.
  const [immediate, setImmediate] = useState<ImmediateState>(IMMEDIATE_IDLE)

  const resetMutations = useCallback(() => {
    pair.reset()
    ones.reset()
    setImmediate(IMMEDIATE_IDLE)
  }, [pair, ones])

  const cancel = useCallback(() => {
    resetMutations()
    setActive({ type: 'none' })
  }, [resetMutations])

  const startAddPair = useCallback(() => {
    resetMutations()
    setActive({ type: 'adding', kind: 'attendance' })
  }, [resetMutations])

  const startEditPair = useCallback(
    (id: number) => {
      resetMutations()
      setActive({ type: 'editing', kind: 'attendance', id })
    },
    [resetMutations],
  )

  const startDeletePair = useCallback(
    (id: number) => {
      resetMutations()
      setActive({ type: 'deleting', kind: 'attendance', id })
    },
    [resetMutations],
  )

  const startAddOnes = useCallback(() => {
    resetMutations()
    setActive({ type: 'adding', kind: 'ones' })
  }, [resetMutations])

  const startEditOnes = useCallback(
    (id: number) => {
      resetMutations()
      setActive({ type: 'editing', kind: 'ones', id })
    },
    [resetMutations],
  )

  const startDeleteOnes = useCallback(
    (id: number) => {
      resetMutations()
      setActive({ type: 'deleting', kind: 'ones', id })
    },
    [resetMutations],
  )

  // שער-טופס רך: פותח פאנל-אישור-inline בכרטיס (ל-"אשר" ללא טופס-שנמסר).
  const startApproveOnes = useCallback(
    (id: number) => {
      resetMutations()
      setActive({ type: 'confirming-approve', id })
    },
    [resetMutations],
  )

  const submitAddPair = useCallback(
    (values: PairFormValues) => {
      const times = normalizePairTimes
        ? normalizePairTimes(values.entry_time, values.exit_time, null)
        : { entry_time: values.entry_time, exit_time: values.exit_time }
      pair
        .add({
          avreich_id: avreichId,
          seder_id: sederId,
          date,
          entry_time: times.entry_time,
          exit_time: times.exit_time || undefined,
          entry_note: values.entry_note.trim() || null,
        })
        .then(() => setActive({ type: 'none' }))
        .catch(() => {
          /* השגיאה מוצגת דרך pairStatus.add.error */
        })
    },
    [pair, avreichId, sederId, date, normalizePairTimes],
  )

  const submitEditPair = useCallback(
    (values: PairFormValues) => {
      if (active.type !== 'editing' || active.kind !== 'attendance') return
      const { id } = active
      const times = normalizePairTimes
        ? normalizePairTimes(values.entry_time, values.exit_time, id)
        : { entry_time: values.entry_time, exit_time: values.exit_time }
      pair
        .update(id, {
          entry_time: times.entry_time,
          exit_time: times.exit_time || undefined,
          entry_note: values.entry_note.trim() || null,
        })
        .then(() => setActive({ type: 'none' }))
        .catch(() => {
          /* השגיאה מוצגת דרך pairStatus.edit.error */
        })
    },
    [pair, active, normalizePairTimes],
  )

  const confirmDeletePair = useCallback(() => {
    if (active.type !== 'deleting' || active.kind !== 'attendance') return
    const { id } = active
    pair
      .delete(id)
      .then(() => setActive({ type: 'none' }))
      .catch(() => {
        /* השגיאה מוצגת דרך pairStatus.delete.error */
      })
  }, [pair, active])

  const submitAddOnes = useCallback(
    async (data: OnesSubmitData) => {
      const payload = data as Pick<ReportOnesPayload, 'ones_type' | 'absent_from' | 'absent_to' | 'reason'>
      const times = normalizeOnesTimes
        ? normalizeOnesTimes(payload.absent_from, payload.absent_to, null)
        : { absent_from: payload.absent_from, absent_to: payload.absent_to }
      await ones.create({
        avreich_id: avreichId,
        seder_id: sederId,
        date,
        ones_type: payload.ones_type,
        absent_from: times.absent_from,
        absent_to: times.absent_to,
        reason: payload.reason,
      })
      setActive({ type: 'none' })
    },
    [ones, avreichId, sederId, date, normalizeOnesTimes],
  )

  const submitEditOnes = useCallback(
    async (data: OnesSubmitData) => {
      if (active.type !== 'editing' || active.kind !== 'ones') return
      const patch = data as UpdateOnesPayload
      // נרמול רק כששני הקצוות נשלחו (הטופס תמיד שולח את שניהם); exclude=הנערך.
      const normalized =
        normalizeOnesTimes && patch.absent_from && patch.absent_to
          ? { ...patch, ...normalizeOnesTimes(patch.absent_from, patch.absent_to, active.id) }
          : patch
      await ones.update(active.id, normalized)
      setActive({ type: 'none' })
    },
    [ones, active, normalizeOnesTimes],
  )

  const confirmDeleteOnes = useCallback(() => {
    if (active.type !== 'deleting' || active.kind !== 'ones') return
    const { id } = active
    ones
      .delete(id)
      .then(() => setActive({ type: 'none' }))
      .catch(() => {
        /* השגיאה מוצגת דרך onesStatus.delete.error */
      })
  }, [ones, active])

  // עדכון-אונס מיידי (אשר/דחה/checkbox "טופס נמסר") - לא פותח עורך, לכן לא נוגע
  // ב-active. השגיאה נתפסת כאן ומאוכסנת ב-slot היחיד (מזוהה לפי onesId); מחזיר
  // האם הצליח כדי שקוראים כמו שער-האישור יוכלו לסגור את הפאנל רק בהצלחה.
  const immediateUpdateOnes = useCallback(
    async (id: number, patch: UpdateOnesPayload): Promise<boolean> => {
      setImmediate({ onesId: id, isPending: true, error: null })
      try {
        await ones.update(id, patch)
        setImmediate(IMMEDIATE_IDLE)
        return true
      } catch (err) {
        setImmediate({ onesId: id, isPending: false, error: err as ApiError })
        return false
      }
    },
    [ones],
  )

  // אישור מתוך שער-הטופס: מסמן טופס-נמסר ומאשר בפעולה אחת (שומר על האינווריאנט
  // "אושר => טופס"). נסגר רק בהצלחה - בכישלון הפאנל נשאר פתוח והשגיאה מוצגת.
  const confirmApproveOnes = useCallback(async () => {
    if (active.type !== 'confirming-approve') return
    const ok = await immediateUpdateOnes(active.id, { form_submitted: true, status: 'approved' })
    if (ok) setActive({ type: 'none' })
  }, [active, immediateUpdateOnes])

  return {
    active,
    immediate,
    start: {
      addPair: startAddPair,
      editPair: startEditPair,
      deletePair: startDeletePair,
      addOnes: startAddOnes,
      editOnes: startEditOnes,
      deleteOnes: startDeleteOnes,
      approveOnes: startApproveOnes,
    },
    cancel,
    reset: cancel,
    submitAddPair,
    submitEditPair,
    confirmDeletePair,
    submitAddOnes,
    submitEditOnes,
    confirmDeleteOnes,
    confirmApproveOnes,
    immediateUpdateOnes,
    pairStatus: pair.status,
    onesStatus: ones.status,
  }
}
