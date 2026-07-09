import type { ReactNode } from 'react'
import { Modal } from './Modal'
import type { ApiError } from '../../api/apiError'

type ConfirmDialogProps = {
  isOpen: boolean
  onClose: () => void
  onConfirm: () => void | Promise<void>
  title: string
  message: ReactNode
  confirmLabel?: string
  cancelLabel?: string
  variant?: 'danger' | 'primary'
  isLoading?: boolean
  error?: ApiError | null
}

export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'אישור',
  cancelLabel = 'ביטול',
  variant = 'danger',
  isLoading = false,
  error = null,
}: ConfirmDialogProps) {
  const confirmClasses =
    variant === 'danger'
      ? 'rounded-lg bg-red-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-600 disabled:opacity-60'
      : 'rounded-lg bg-(--color-primary) px-4 py-2 text-sm font-medium text-white transition hover:bg-(--color-primary-hover) disabled:opacity-60'

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      footer={
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="rounded-lg border border-(--color-border) px-4 py-2 text-sm text-(--color-text-secondary) transition hover:bg-(--color-primary-soft) disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isLoading}
            className={confirmClasses}
          >
            {isLoading ? 'מבצע...' : confirmLabel}
          </button>
        </div>
      }
    >
      <div className="text-sm text-(--color-text-primary)">{message}</div>
      {error && (
        <div className="mt-3 rounded-md bg-(--color-danger-bg) px-2.5 py-2 text-xs text-(--color-danger-text)">
          {error.message}
        </div>
      )}
    </Modal>
  )
}
