import type { Project } from '@/types'
import { useRouteMaskNavigate } from './route-mask'

type ProjectLinkProps = Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'onClick'> & { project: Project }

/** Opens a project: its live site in a new tab, or its page behind the wipe. */
export function ProjectLink({ project, ...props }: ProjectLinkProps) {
  const go = useRouteMaskNavigate()
  if (project.external) return <a {...props} href={project.external} target="_blank" rel="noopener noreferrer" />
  const href = `/work/${project.slug}`
  return (
    <a
      {...props}
      href={href}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
        e.preventDefault()
        go(href)
      }}
    />
  )
}
