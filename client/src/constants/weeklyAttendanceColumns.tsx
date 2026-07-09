import type { ColDef } from 'ag-grid-community'
import type { WeeklyRow } from '../components/attendance/WeeklyMatrix'
import type { AttendanceDaySummary } from '../types/attendance.type'
import type { BonusAvailable, BonusReported, ReportBonusPayload, RemoveBonusPayload } from '../types/bonus.type'
import { getHebrewDayShort } from '../utils/time'
import { STATUS_CONFIG } from './attendanceStatus'
import { StatusCell } from '../components/attendance/StatusCell'
import { ChevronToggle } from '../components/ui/ChevronToggle'
import { BonusValueDisplay } from '../components/attendance/table/BonusValueDisplay'
import { BonusInputCell } from '../components/attendance/table/BonusInputCell'
import { formatFullName } from '../utils/name'

/**
 * בונה את הטקסט המתאר את הסטטוס של יום עבור tooltip של תא יום קליקבילי.
 * משחזר את ה-tooltip של `StatusCell` (סטטוס + אונס ממתין + יציאה אוטומטית) כי
 * ה-`pointer-events-none` על העטיפה הפנימית חוסם את ה-titles של רכיבי הילדים.
 */
function buildDayStatusText(dayData: AttendanceDaySummary | null | undefined): string {
  if (!dayData?.status) return 'אין נתונים'
  const parts: string[] = [STATUS_CONFIG[dayData.status].label]
  if (dayData.ones_pending) parts.push('אונס שממתין לאישור')
  if (dayData.auto_exit) parts.push('יציאה אוטומטית')
  return parts.join(' · ')
}

/** טקסט מתאר ערך בונוס לטולטיפ של תא בונוס יומי קליקבילי. */
function buildBonusValueText(
  bonus: BonusAvailable,
  report: BonusReported | undefined,
): string {
  if (!report) return `${bonus.name}: לא דווח`
  if (bonus.value_type === 'boolean') return `${bonus.name}: דווח`
  const optLabel = bonus.options.find((o) => o.value === report.value)?.label
  return `${bonus.name}: ${optLabel ?? report.value ?? '—'}`
}

type BuildWeeklyColumnsArgs = {
  dates: string[]
  weeklyBonuses: BonusAvailable[]
  sederId: number
  /** התאריך שיישלח עם דיווח בונוס שבועי (החמישי של שבוע הלוח). */
  weeklyReportDate: string
  onToggleExpand: (avreichId: number) => void
  onFocusDaily: (avreichId: number, date: string) => void
  onReportBonus: (payload: ReportBonusPayload) => void
  onRemoveBonus: (payload: RemoveBonusPayload) => void
}

/**
 * בונה את הגדרות העמודות של הטבלה השבועית.
 *
 * מבנה:
 * 1. עמודה ראשונה (pinned right): שם האברך + chevron בשורת status,
 *    או שם הבונוס באינדנטציה בשורת bonus.
 * 2. 7 עמודות יום: status row → `StatusCell`, bonus row → `BonusValueDisplay`.
 *    קליק על כל תא יום (לא משנה kind) → `onFocusDaily(avreichId, date)`.
 * 3. עמודות בונוסים שבועיים: רק בשורת status, מציגות `BonusInputCell` לדיווח inline.
 *    בשורת bonus — תא ריק (לא רלוונטי).
 */
export function buildWeeklyColumns({
  dates,
  weeklyBonuses,
  sederId,
  weeklyReportDate,
  onToggleExpand,
  onFocusDaily,
  onReportBonus,
  onRemoveBonus,
}: BuildWeeklyColumnsArgs): ColDef<WeeklyRow>[] {
  const nameCol: ColDef<WeeklyRow> = {
    headerName: 'שם',
    minWidth: 200,
    width: 220,
    flex: 0,
    pinned: 'right',
    sortable: false,
    filter: false,
    cellStyle: { display: 'flex', alignItems: 'center' },
    cellRenderer: (p: { data?: WeeklyRow }) => {
      if (!p.data) return null
      if (p.data.kind === 'status') {
        return (
          <div className="flex w-full items-center gap-1.5">
            <ChevronToggle
              isOpen={p.data.isExpanded}
              onToggle={() => onToggleExpand(p.data!.avreichId)}
              label={p.data.isExpanded ? 'קפל אברך' : 'הרחב אברך'}
            />
            <span className="truncate font-medium text-(--color-text-primary)">
              {formatFullName({ first_name: p.data.firstName, last_name: p.data.lastName })}
            </span>
          </div>
        )
      }
      return (
        <div className="flex w-full items-center gap-1.5 ps-6">
          <span
            className="inline-block h-3 w-0.5 shrink-0 rounded-full bg-(--color-border)"
            aria-hidden
          />
          <span
            className="truncate text-xs text-(--color-text-secondary)"
            title={p.data.bonus.name}
          >
            {p.data.bonus.name}
          </span>
        </div>
      )
    },
  }

  const dayColumns: ColDef<WeeklyRow>[] = dates.map((dateStr) => {
    const [, month, day] = dateStr.split('-')
    const dayHeader = `${getHebrewDayShort(dateStr)} ${Number(day)}/${Number(month)}`
    return {
      headerName: dayHeader,
      width: 110,
      minWidth: 80,
      flex: 1,
      sortable: false,
      filter: false,
      // ה-cell עצמו flex; ה-renderer עוטף ב-div בגובה מלא כדי שה-hover יכסה את כל התא.
      cellStyle: { padding: 0 },
      onCellClicked: (event) => {
        if (!event.data) return
        onFocusDaily(event.data.avreichId, dateStr)
      },
      cellRenderer: (p: { data?: WeeklyRow }) => {
        if (!p.data) return null
        const fullName = formatFullName({ first_name: p.data.firstName, last_name: p.data.lastName })
        // tooltip מורכב: פרטי התא עצמו (סטטוס/בונוס) + רמז הניווט.
        // משחזר ידנית את המידע של ה-StatusCell/BonusValueDisplay כי
        // pointer-events-none חוסם את ה-titles הפנימיים שלהם.
        const detailText =
          p.data.kind === 'status'
            ? buildDayStatusText(p.data.daysByDate[dateStr])
            : buildBonusValueText(p.data.bonus, p.data.reportsByDate[dateStr])
        const tooltip = `${fullName} · ${dayHeader}\n${detailText}\n← לחץ למעבר לפירוט יומי`
        const inner =
          p.data.kind === 'status' ? (
            (() => {
              const dayData = p.data.daysByDate[dateStr] ?? null
              return (
                <StatusCell
                  status={dayData?.status ?? null}
                  autoExit={dayData?.auto_exit}
                  onesPending={dayData?.ones_pending}
                />
              )
            })()
          ) : (
            <BonusValueDisplay bonus={p.data.bonus} report={p.data.reportsByDate[dateStr]} />
          )
        // pointer-events-none על העטיפה הפנימית: גורם לדפדפן להתעלם מהאלמנטים
        // הפנימיים לצורך hover/title. ככה ה-title של ה-div החיצוני (המעבר) תמיד
        // נראה במקום ה-titles הפנימיים של ה-chip/StatusCell. הקליק עדיין עובד —
        // הוא נתפס ע"י AG Grid דרך onCellClicked, לא דרך bubbling רגיל של DOM.
        return (
          <div
            title={tooltip}
            className="weekly-day-cell flex h-full w-full cursor-pointer items-center justify-center transition-colors"
          >
            <div className="pointer-events-none flex items-center justify-center">{inner}</div>
          </div>
        )
      },
    }
  })

  const sortedWeekly = [...weeklyBonuses].sort((a, b) => a.display_order - b.display_order)
  const weeklyCols: ColDef<WeeklyRow>[] = sortedWeekly.map((bonus) => {
    const isSelect = bonus.value_type === 'select'
    return {
      headerName: bonus.name,
      headerTooltip: `${bonus.name} (שבועי)`,
      width: isSelect ? 140 : 100,
      minWidth: isSelect ? 130 : 90,
      flex: 0,
      sortable: false,
      filter: false,
      cellStyle: { display: 'flex', alignItems: 'center', justifyContent: 'center' },
      cellRenderer: (p: { data?: WeeklyRow }) => {
        if (!p.data) return null
        if (p.data.kind !== 'status') return null // bonus rows: לא רלוונטי
        const report: BonusReported | undefined = p.data.weeklyBonusReports.find(
          (r) => r.bonus_code === bonus.code,
        )
        return (
          <BonusInputCell
            bonus={bonus}
            report={report}
            avreichId={p.data.avreichId}
            sederId={sederId}
            date={weeklyReportDate}
            onReport={onReportBonus}
            onRemove={onRemoveBonus}
          />
        )
      },
    }
  })

  return [nameCol, ...dayColumns, ...weeklyCols]
}
