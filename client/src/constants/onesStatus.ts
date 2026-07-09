export const ONES_STATUS_CONFIG: Record<
  'pending' | 'approved' | 'rejected',
  { label: string; classes: string }
> = {
  pending:  { label: 'ממתין', classes: 'bg-gray-100 text-gray-600' },
  approved: { label: 'אושר',  classes: 'bg-emerald-100 text-emerald-700' },
  rejected: { label: 'נדחה',  classes: 'bg-red-100 text-red-700' },
}
