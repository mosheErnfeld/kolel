import { useCallback, useEffect, useRef, useState } from 'react'
import { useExportAttendanceMutation } from '../react-query/attendance'
import { exportAttendanceReport } from '../lib/excel/exportAttendanceReport'
import { createDefaultExportConfig } from '../constants/attendanceExport'
import type { AttendanceExportResponse } from '../types/attendance.type'

export type ReportInputs = { seder_id: number | null; from: string; to: string }

function sameInputs(a: ReportInputs, b: ReportInputs): boolean {
  return a.seder_id === b.seder_id && a.from === b.from && a.to === b.to
}

export function useAttendanceReportExport() {
  const { mutate, reset, isPending, isError, error, isSuccess, data } = useExportAttendanceMutation()
  const [report, setReport] = useState<AttendanceExportResponse | null>(null)
  const [isPanelOpen, setIsPanelOpen] = useState(false)
  const [pendingAction, setPendingAction] = useState<'quick' | 'custom' | null>(null)
  const snapshotRef = useRef<ReportInputs | null>(null)
  const currentInputsRef = useRef<ReportInputs | null>(null)
  const isPendingRef = useRef(isPending)
  useEffect(() => {
    isPendingRef.current = isPending
  }, [isPending])

  const resetCustom = useCallback(() => {
    setReport(null)
    setIsPanelOpen(false)
    snapshotRef.current = null
  }, [])

  /** true אם `values` (הקלט שאיתו נשלחה הבקשה) כבר לא תואם לקלט המוצג כרגע בטופס - קרה שינוי בזמן שהבקשה הייתה באוויר. */
  const isStaleRequest = useCallback((values: ReportInputs) => {
    const current = currentInputsRef.current
    return current !== null && !sameInputs(current, values)
  }, [])

  const runQuickExport = useCallback(
    (values: ReportInputs) => {
      if (!values.seder_id) return
      resetCustom()
      setPendingAction('quick')
      mutate(
        { sederId: values.seder_id, from: values.from, to: values.to },
        {
          onSuccess: (r) => {
            if (r.rows.length > 0) {
              exportAttendanceReport(r, createDefaultExportConfig(r.bonus_columns))
            }
          },
          onSettled: () => {
            setPendingAction(null)
            if (isStaleRequest(values)) reset()
          },
        },
      )
    },
    [mutate, resetCustom, isStaleRequest, reset],
  )

  const runCustomExport = useCallback(
    (values: ReportInputs) => {
      if (!values.seder_id) return
      setPendingAction('custom')
      mutate(
        { sederId: values.seder_id, from: values.from, to: values.to },
        {
          onSuccess: (r) => {
            if (isStaleRequest(values) || r.rows.length === 0) {
              resetCustom()
              return
            }
            setReport(r)
            snapshotRef.current = values
            setIsPanelOpen(true)
          },
          onSettled: () => {
            setPendingAction(null)
            if (isStaleRequest(values)) reset()
          },
        },
      )
    },
    [mutate, resetCustom, isStaleRequest, reset],
  )

  const handleInputsChange = useCallback(
    (values: ReportInputs) => {
      currentInputsRef.current = values

      const snap = snapshotRef.current
      if (snap && !sameInputs(snap, values)) {
        resetCustom()
      }

      if (!isPendingRef.current) {
        reset()
      }
    },
    [resetCustom, reset],
  )

  const isEmptyRange = isSuccess && data?.rows.length === 0

  return {
    report,
    isPanelOpen,
    pendingAction,
    isPending,
    isError,
    error,
    isEmptyRange,
    runQuickExport,
    runCustomExport,
    handleInputsChange,
  }
}
