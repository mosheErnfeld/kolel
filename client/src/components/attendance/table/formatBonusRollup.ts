import type { BonusAvailable, BonusReported } from '../../../types/bonus.type'

export type BonusRollupDisplay = {
  summary: string
  title: string
  details: Array<{ value: string; label: string; count: number }>
}

export function formatBonusRollup(bonus: BonusAvailable, reports: BonusReported[]): BonusRollupDisplay {
  const matching = reports.filter((report) => report.bonus_code === bonus.code)
  if (matching.length === 0) {
    return { summary: '—', title: `${bonus.name}: לא דווח`, details: [] }
  }

  if (bonus.value_type === 'boolean') {
    return {
      summary: String(matching.length),
      title: `${bonus.name}: ${matching.length}`,
      details: [],
    }
  }

  const counts = new Map<string, number>()
  for (const report of matching) {
    if (!report.value) continue
    counts.set(report.value, (counts.get(report.value) ?? 0) + 1)
  }

  if (counts.size === 0) {
    return { summary: '—', title: `${bonus.name}: לא דווח`, details: [] }
  }

  const optionLabels = new Map(bonus.options.map((option) => [option.value, option.label]))
  const details = [...counts.entries()].map(([value, count]) => ({
    value,
    label: optionLabels.get(value) ?? value,
    count,
  }))

  return {
    summary: String([...counts.values()].reduce((sum, count) => sum + count, 0)),
    title: `${bonus.name}\n${details.map((item) => `${item.label}: ${item.count}`).join('\n')}`,
    details,
  }
}
