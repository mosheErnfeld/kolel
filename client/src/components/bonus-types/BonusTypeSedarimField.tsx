import { useQuery } from '@tanstack/react-query'
import { Controller, type Control } from 'react-hook-form'
import { sedarimQueries } from '../../react-query/sedarim'
import { BonusTypeSedarimSelector } from './BonusTypeSedarimSelector'
import { LoadingPage } from '../LoadingPage'
import type { BonusTypeFormValues } from '../../types/bonusType.type'

type BonusTypeSedarimFieldProps = {
  control: Control<BonusTypeFormValues>
  /** סדרים שיש להם דיווחים — לתצוגת תג "יש דיווחים" וטיפול ב-soft deactivate */
  sedarimWithReports?: number[]
}

/**
 * Wrapper משותף ל-Add ו-Edit modals של סוגי בונוסים: עוטף את ה-Controller של
 * `sedarim_ids`, ה-loading state של רשימת הסדרים, וה-BonusTypeSedarimSelector.
 */
export function BonusTypeSedarimField({
  control,
  sedarimWithReports,
}: BonusTypeSedarimFieldProps) {
  const sedarimQ = useQuery(sedarimQueries.list())

  if (sedarimQ.isLoading) {
    return <LoadingPage message="טוען סדרים..." />
  }

  return (
    <Controller
      control={control}
      name="sedarim_ids"
      render={({ field }) => (
        <BonusTypeSedarimSelector
          sedarim={sedarimQ.data ?? []}
          value={field.value}
          onChange={field.onChange}
          sedarimWithReports={sedarimWithReports}
        />
      )}
    />
  )
}
