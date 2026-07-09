type BoolIconProps = {
  value: boolean | null
}

export function BoolIcon({ value }: BoolIconProps) {
  if (value == null)
    return <span className="text-(--color-text-muted)">—</span>
  return (
    <span className={value ? 'font-medium text-emerald-700' : 'font-medium text-red-600'}>
      {value ? '✓' : '✗'}
    </span>
  )
}
