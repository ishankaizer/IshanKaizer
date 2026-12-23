import { cn } from '@/lib/utils'

interface SectionHeaderProps {
  title: React.ReactNode
  description?: React.ReactNode
  className?: string
  id?: string
}

/** One plain heading, and a line under it only when there is something to say. */
export function SectionHeader({ title, description, className, id }: SectionHeaderProps) {
  return (
    <div className={cn('flex flex-col gap-4', className)}>
      <h2 id={id} className="display text-[clamp(2.5rem,6vw,5rem)] text-ink">
        {title}
      </h2>
      {description && <p className="prose-measure text-lg text-ink-soft sm:text-xl">{description}</p>}
    </div>
  )
}
