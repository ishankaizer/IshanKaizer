import { useState } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react'
import { Container } from '@/components/common/container'
import { ProjectStage } from '@/components/three/project-stage'
import { lastProject } from '@/components/three/bench'
import type { Project } from '@/types'
import { ProjectLink } from './project-link'

/**
 * Every project as an object in its own small set. Pointing at (or tabbing to) a name
 * brings its object out and turns the section that project's colour; clicking
 * the name opens the project. Without a hovering pointer, the arrows step
 * through the objects and the names below are plain links.
 */
export function WorkIndex({ projects }: { projects: Project[] }) {
  const [active, setActive] = useState(() => Math.max(0, projects.findIndex((p) => p.slug === lastProject())))
  const project = projects[active]
  const step = (by: number) => setActive((i) => (i + by + projects.length) % projects.length)
  const round = 'grid size-12 place-items-center rounded-full border-2 border-current transition-transform active:scale-95'

  return (
    <section
      id="work"
      className="work scroll-mt-16"
      style={{ '--work-bg': project.toy?.ground, '--work-ink': project.toy?.ink } as React.CSSProperties}
    >
      <span aria-hidden className="sheet-foot" />
      <Container className="work__body grid gap-x-10 pb-28 pt-24 sm:pt-28 lg:min-h-[calc(100svh-4rem)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:grid-rows-[auto_1fr] lg:pb-24 lg:pt-24">
        <div>
          <h2 className="display text-[clamp(2.5rem,6vw,5rem)] lg:text-[clamp(1.6rem,2.4vw,2.25rem)]">My work</h2>
          <p className="mt-3 max-w-md text-lg">Drag to look around, tap to see what it does.</p>
        </div>

        <div className="mt-6 flex flex-col lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-0">
          <ProjectStage project={project} className="-mx-5 h-[min(118vw,32rem)] sm:-mx-8 lg:mx-0 lg:h-auto lg:min-h-[26rem] lg:flex-1" />

          <div className="mt-6 flex items-start gap-4 lg:mt-7">
            <button type="button" aria-label="Previous project" onClick={() => step(-1)} className={round}>
              <ArrowLeft className="size-5" />
            </button>
            <div className="min-h-[9.5rem] flex-1 text-center sm:min-h-[7.5rem]" aria-live="polite">
              <p className="title text-2xl">{project.title}</p>
              <p className="mx-auto mt-1 max-w-[46ch] leading-snug">{project.tagline}</p>
              <ProjectLink
                project={project}
                carry
                className="mt-1 inline-flex min-h-11 items-center gap-1.5 font-semibold underline decoration-2 underline-offset-4"
              >
                {project.external ? 'Visit the live site' : 'See the project'}
                {project.external && <ArrowUpRight className="size-4" />}
              </ProjectLink>
            </div>
            <button type="button" aria-label="Next project" onClick={() => step(1)} className={round}>
              <ArrowRight className="size-5" />
            </button>
          </div>
        </div>

        <ol className="mt-10 divide-y divide-current/20 border-y border-current/20 lg:mt-8 lg:flex lg:flex-col lg:justify-center lg:divide-y-0 lg:border-0">
          {projects.map((p, i) => (
            <li key={p.slug}>
              <ProjectLink
                project={p}
                carry
                data-active={i === active}
                onPointerEnter={(e) => e.pointerType === 'mouse' && setActive(i)}
                onFocus={(e) => e.currentTarget.matches(':focus-visible') && setActive(i)}
                className="work-row flex lg:w-fit items-center justify-between gap-4 py-3.5 lg:py-[0.32em]"
              >
                <span className="work-row__title whitespace-nowrap">{p.title}</span>
                <span className="text-right text-sm leading-tight lg:hidden">{p.disciplines[0]}</span>
              </ProjectLink>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  )
}
