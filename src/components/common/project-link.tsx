import { useNavigate } from 'react-router-dom'
import { benchIsUp, carryBench } from '@/components/three/bench'
import type { Project } from '@/types'
import { useRouteMaskNavigate } from './route-mask'

type ProjectLinkProps = Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'onClick'> & {
  project: Project
  /** The object is already on screen, so take it along instead of wiping the page. */
  carry?: boolean
}

/** Opens a project: its live site in a new tab, or its page on this one. */
export function ProjectLink({ project, carry, ...props }: ProjectLinkProps) {
  const go = useRouteMaskNavigate()
  const navigate = useNavigate()
  if (project.external) return <a {...props} href={project.external} target="_blank" rel="noopener noreferrer" />
  const href = `/work/${project.slug}`
  return (
    <a
      {...props}
      href={href}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
        e.preventDefault()
        if (carry && benchIsUp()) {
          carryBench()
          navigate(href)
        } else go(href)
      }}
    />
  )
}
