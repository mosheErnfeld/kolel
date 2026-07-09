import { X } from 'lucide-react'

type InlineConfirmDeleteProps = {
  question?: string
  confirmLabel?: string
  /** גוון כפתור-האישור: danger (מחיקה, ברירת-מחדל) או approve (אישור חיובי). */
  tone?: 'danger' | 'approve'
  isPending: boolean
  onConfirm: () => void
  onCancel: () => void
}

const CONFIRM_TONE_CLASSES: Record<'danger' | 'approve', string> = {
  danger: 'bg-(--color-danger-bg) text-(--color-danger-text)',
  approve: 'bg-emerald-600 text-white',
}

export function InlineConfirmDelete({
  question = 'למחוק?',
  confirmLabel = 'מחק',
  tone = 'danger',
  isPending,
  onConfirm,
  onCancel,
}: InlineConfirmDeleteProps) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-sm text-(--color-text-secondary)">{question}</span>
      <button
        type="button"
        onClick={onConfirm}
        disabled={isPending}
        className={`inline-flex items-center justify-center rounded-lg px-3 py-1.5 text-xs font-medium transition hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-60 ${CONFIRM_TONE_CLASSES[tone]}`}
      >
        {isPending ? '...' : confirmLabel}
      </button>
      <button
        type="button"
        onClick={onCancel}
        disabled={isPending}
        className="grid h-6 w-6 place-items-center rounded text-(--color-text-muted) transition hover:bg-(--color-border) disabled:cursor-not-allowed disabled:opacity-60"
        aria-label="ביטול"
      >
        <X size={14} strokeWidth={2} />
      </button>
    </div>
  )
}
