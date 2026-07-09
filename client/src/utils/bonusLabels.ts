import type { BonusFrequency, BonusScope, BonusValueType } from '../types/bonus.type'

const FREQUENCY_HE: Record<BonusFrequency, string> = {
  daily: 'יומי',
  weekly: 'שבועי',
  monthly: 'חודשי',
  one_time: 'חד-פעמי',
}

const SCOPE_HE: Record<BonusScope, string> = {
  per_avreich: 'לאברך',
  per_seder: 'לאברך + סדר',
}

const VALUE_TYPE_HE: Record<BonusValueType, string> = {
  boolean: 'בוליאני',
  select: 'בחירה',
}

export const frequencyLabel = (f: BonusFrequency): string => FREQUENCY_HE[f]
export const scopeLabel = (s: BonusScope): string => SCOPE_HE[s]
export const valueTypeLabel = (v: BonusValueType): string => VALUE_TYPE_HE[v]
