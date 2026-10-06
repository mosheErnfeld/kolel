export type CalendarDayType = 'learning' | 'no_learning' | 'undefined'
export type CalendarDayTypeSource = 'override' | 'default'
export type CalendarPeriodType = 'zman' | 'bein_hazmanim'
export type CalendarSederSource =
  | 'pattern'
  | 'fallback'
  | 'override'
  | 'canceled'
  | 'off_pattern'

export type CalendarPeriodRef = {
  id: number
  name: string
  period_type: CalendarPeriodType
}

export type CalendarPeriod = {
  id: number
  name: string
  period_type: CalendarPeriodType
  start_date: string
  end_date: string
  note: string | null
  created_at: string
  updated_at: string
  updated_by: number | null
}

export type PeriodPayload = {
  name: string
  period_type: CalendarPeriodType
  start_date: string
  end_date: string
  note?: string | null
}

export type CreatePeriodPayload = PeriodPayload
export type UpdatePeriodPayload = PeriodPayload

export type PeriodFormValues = {
  name: string
  period_type: CalendarPeriodType
  start_date: string
  end_date: string
  note: string
}

export type PeriodOverlapDetails = {
  overlapping_id: number
  name: string
  start_date: string
  end_date: string
}

export type CalendarDaySeder = {
  seder_id: number
  operates: boolean
  start_time?: string
  end_time?: string
  source: CalendarSederSource
  note: string | null
}

export type CalendarDay = {
  date: string
  period: CalendarPeriodRef | null
  day_type: CalendarDayType
  day_type_source: CalendarDayTypeSource
  reason: string | null
  sedarim: CalendarDaySeder[]
}

export type CalendarDaysResponse = {
  from: string
  to: string
  days: CalendarDay[]
}

export type SederMeta = {
  name: string
  colorIndex: number
  start_time: string
  end_time: string
}

export type SederMetaMap = Map<number, SederMeta>

export type SederDaysMap = Map<number, PatternDays>

export type SederLegendItem = SederMeta & { id: number }

export type SederDisplaySource = CalendarSederSource | 'not_operating'

export type SederDisplayRow = {
  seder_id: number
  name: string
  colorIndex: number
  operates: boolean
  start_time: string | null
  end_time: string | null
  source: SederDisplaySource
  note: string | null
}

export type CalendarDayEditableType = 'learning' | 'no_learning'

export type UpdateDaySederItem = {
  seder_id: number
  is_canceled?: boolean
  start_time?: string
  end_time?: string
  start_offset_minutes?: number
  end_offset_minutes?: number
  note?: string | null
}

export type UpdateDayPayload = {
  day_type?: CalendarDayEditableType | null
  reason?: string | null
  sedarim?: UpdateDaySederItem[]
}

export type SederFormMode = 'default' | 'canceled' | 'custom'

export type SederFormRow = {
  seder_id: number
  name: string
  colorIndex: number
  source: SederDisplaySource
  operates: boolean
  start_time: string | null
  end_time: string | null
  note: string | null
  mode: SederFormMode
  hoursMode: 'absolute' | 'relative'
  start_time_input: string
  end_time_input: string
  start_offset_minutes: string
  end_offset_minutes: string
}

export type DayFormValues = {
  day_type: CalendarDayEditableType
  reason: string
  sedarim: SederFormRow[]
}

export type WeekDayKey = 'sun' | 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat'

export type PatternDays = Record<WeekDayKey, boolean>

export type SederPatternRow = {
  id: number
  seder_id: number
  effective_from: string
  sun: 0 | 1
  mon: 0 | 1
  tue: 0 | 1
  wed: 0 | 1
  thu: 0 | 1
  fri: 0 | 1
  sat: 0 | 1
  created_at: string
  updated_at: string
  updated_by: number | null
}

export type SederPatternGroup = {
  seder_id: number
  name: string
  effective: SederPatternRow | null
  source: 'pattern' | 'fallback'
  history: SederPatternRow[]
}

export type PatternDaysDiff = {
  added: WeekDayKey[]
  removed: WeekDayKey[]
}

export type ActivityDaysChange = {
  lines: string[]
  nextWeek: boolean
}

export type SederActivityDaysView = {
  isLoading: boolean
  isError: boolean
  currentDays: PatternDays
  pendingDayKey: WeekDayKey | null
}

export type CreatePatternPayload = {
  seder_id: number
  effective_from: string
  days: PatternDays
}

export type UpdatePatternDaysPayload = {
  days: PatternDays
}

export type PatternWriteDecision =
  | { kind: 'put'; id: number }
  | { kind: 'post'; effective_from: string }
