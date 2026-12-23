import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ProjectCover } from '@/components/common/project-cover'
import type { Project } from '@/types'
import type { WorkStage } from '@/three/work-stage'
import { cn } from '@/lib/utils'
import { dropBench, enqueue, getBench, rememberProject, takeCarried } from './bench'

interface ProjectStageProps {
  project: Project
  className?: string
  priority?: boolean
}

/**
 * The project as an object in its own set: drag to look around it, tap to
 * make it do its thing. The canvas fills the whole coloured section on wide
 * screens, and the box here only says where the object should stand. The cover
 * image stands in until the set is drawn, or if it never can be.
 */
export function ProjectStage({ project, className, priority }: ProjectStageProps) {
  const host = useRef<HTMLDivElement>(null)
  const focus = useRef<HTMLDivElement>(null)
  const slug = useRef(project.slug)
  slug.current = project.slug
  const [stage, setStage] = useState<WorkStage | undefined>(() => getBench().stage)
  const ready = Boolean(stage)

  useLayoutEffect(() => {
    const at = host.current
    const box = focus.current
    if (!at || !box) return
    const bench = getBench()
    const { canvas } = bench
    at.append(canvas)
    let gone = false
    let io: IntersectionObserver | undefined
    let timer = 0

    const from = takeCarried()
    if (bench.stage) {
      // Arriving with the object in hand: start this page from the top.
      if (from) window.scrollTo({ top: 0, behavior: 'instant' })
      bench.stage.moveTo(box, from)
      setStage(bench.stage)
    } else {
      const lost = () => {
        dropBench()
        if (!gone) setStage(undefined)
      }
      io = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return
          io?.disconnect()
          enqueue(async () => {
            if (gone) return
            const { createWorkStage } = await import('@/three/work-stage')
            const made = await createWorkStage(canvas, box, slug.current, { onLost: lost })
            if (gone) return made.dispose()
            bench.stage = made
            canvas.dataset.ready = 'true'
            made.show(slug.current)
            setStage(made)
          }).catch(lost)
        },
        { rootMargin: '700px 0px' },
      )
      // Let the page's own first paint go ahead of the 3D.
      timer = window.setTimeout(() => io?.observe(at), 120)
    }
    return () => {
      gone = true
      window.clearTimeout(timer)
      io?.disconnect()
      if (!bench.stage) dropBench()
      else if (canvas.parentNode === at) canvas.remove()
    }
  }, [])

  useEffect(() => {
    rememberProject(project.slug)
    getBench().canvas.setAttribute('aria-label', `${project.title} as a 3D object`)
    stage?.show(project.slug)
  }, [stage, project.slug, project.title])

  return (
    <div className={cn('relative flex flex-col lg:static', className)}>
      <div ref={host} className="bench" />
      <div ref={focus} className="relative min-h-0 flex-1">
        <div data-ready={ready} aria-hidden={ready} className="stage-flat absolute inset-0 grid place-items-center p-6 sm:p-12">
          <ProjectCover
            title={project.title}
            src={project.cover}
            position={project.coverPosition}
            priority={priority}
            className="aspect-[4/3] w-full max-w-xl rounded-lg"
          />
        </div>
      </div>
      {project.toy && (
        <button
          type="button"
          onClick={() => stage?.tap()}
          className={cn(
            'work__action mx-auto mt-1 rounded-full px-6 py-3 font-semibold transition-[opacity,transform] active:scale-95',
            !ready && 'pointer-events-none opacity-0',
          )}
        >
          {project.toy.action}
        </button>
      )}
    </div>
  )
}
