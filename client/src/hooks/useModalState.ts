import { useCallback, useState } from 'react'

export function useModalState<TModal>() {
  const [modal, setModal] = useState<TModal | null>(null)
  const close = useCallback(() => setModal(null), [])

  return { modal, open: setModal, close }
}
