import { cn } from '@/lib/utils'
import type { Tone } from '@/types'
import { Container } from './container'

interface SectionProps extends React.HTMLAttributes<HTMLElement> {
  /** Anchor id for in-page navigation. */
  id?: string
  /** The ink this section is printed in. See `.sheet` in index.css. */
  tone: Tone
}

export function Section({ id, tone, className, children, ...props }: SectionProps) {
  return (
    <section id={id} data-tone={tone} className={cn('sheet scroll-mt-16 py-20 sm:py-28 lg:py-32', className)} {...props}>
      <Container>{children}</Container>
    </section>
  )
}
