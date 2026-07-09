import type { ReactNode } from 'react'

type AccordionProps = {
  children: ReactNode
  className?: string
}

export function Accordion({ children, className }: AccordionProps) {
  return (
    <div className={['flex flex-col gap-3', className ?? ''].join(' ').trim()}>
      {children}
    </div>
  )
}
