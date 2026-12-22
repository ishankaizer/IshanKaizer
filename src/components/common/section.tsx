import { cn } from '@/lib/utils'
import { Container } from './container'

interface SectionProps extends React.HTMLAttributes<HTMLElement> {
  /** Anchor id for in-page navigation. */
  id?: string
  /** Subtle recessed background to separate the section from its neighbours. */
  band?: boolean
}

export function Section({ id, band = false, className, children, ...props }: SectionProps) {
  return (
    <section id={id} className={cn('scroll-mt-16 py-20 sm:py-28 lg:py-32', band && 'bg-paper-2', className)} {...props}>
      <Container>{children}</Container>
    </section>
  )
}
