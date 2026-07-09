export const ONES_TYPE_CONFIG: Record<
  'regular' | 'partial',
  { label: string; classes: string; fullLabel: string }
> = {
  regular: { label: 'ר', classes: 'bg-sky-500 text-white', fullLabel: 'רגיל' },
  partial: { label: 'ח', classes: 'bg-violet-500 text-white', fullLabel: 'חלקי' },
}
