import { useEffect, useRef } from 'react'
import { ProjectCover } from '@/components/common/project-cover'
import type { Project } from '@/types'
import { cn } from '@/lib/utils'
import { useStage } from './use-stage'

interface ProjectStageProps {
  project: Project
  className?: string
  priority?: boolean
}

/**
 * The project as an object: drag to turn, tap to make it do its thing. The
 * cover image stands in until the object is drawn, or if it never can be.
 */
export function ProjectStage({ project, className, priority }: ProjectStageProps) {
  const slug = useRef(project.slug)
  slug.current = project.slug
  const { canvas, stage, ready } = useStage(async (el, onLost) => {
    const { createWorkStage } = await import('@/three/work-stage')
    return createWorkStage(el, slug.current, { onLost })
  })

  useEffect(() => {
    stage?.show(project.slug)
  }, [stage, project.slug])

  return (
    <div className={cn('flex flex-col', className)}>
      <div className="relative min-h-0 flex-1">
        <div data-ready={ready} aria-hidden={ready} className="stage-flat absolute inset-0 grid place-items-center p-6 sm:p-12">
          <ProjectCover
            title={project.title}
            src={project.cover}
            position={project.coverPosition}
            priority={priority}
            className="aspect-[4/3] w-full max-w-xl rounded-lg"
          />
        </div>
        <canvas
          ref={canvas}
          data-ready={ready}
          data-cursor="grow"
          role="img"
          aria-label={`${project.title} as a 3D object`}
          className="stage-canvas absolute inset-0"
        />
      </div>
      {project.toy && (
        <button
          type="button"
          onClick={() => stage?.tap()}
          className={cn(
            'mx-auto mt-1 rounded-full border-2 border-current px-6 py-2.5 font-semibold transition-[opacity,transform] active:scale-95',
            !ready && 'pointer-events-none opacity-0',
          )}
        >
          {project.toy.action}
        </button>
      )}
    </div>
  )
}
