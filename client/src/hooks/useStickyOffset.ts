import { useLayoutEffect, useState } from 'react'

export function useStickyOffset() {
  const [el, setEl] = useState<HTMLDivElement | null>(null)
  const [offset, setOffset] = useState(0)

  useLayoutEffect(() => {
    if (!el) return

    const updateOffset = () => setOffset(el.offsetHeight)
    updateOffset()

    const observer = new ResizeObserver(updateOffset)
    observer.observe(el)
    window.addEventListener('resize', updateOffset)

    return () => {
      observer.disconnect()
      window.removeEventListener('resize', updateOffset)
    }
  }, [el])

  return { ref: setEl, offset }
}
