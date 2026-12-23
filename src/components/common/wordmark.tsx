import { site } from '@/data/site'
import { cn } from '@/lib/utils'

/** The name, set the same way as the hero. */
export function Wordmark({ className }: { className?: string }) {
  return <span className={cn('display text-xl leading-none tracking-[-0.03em]', className)}>{site.name}</span>
}
