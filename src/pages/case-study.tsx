import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react'
import { featuredProjects, getAdjacentCaseStudies, getProject } from '@/data/projects'
import type { Project } from '@/types'
import { Seo } from '@/components/common/seo'
import { Container } from '@/components/common/container'
import { ProjectLink } from '@/components/common/project-link'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ProjectStage } from '@/components/three/project-stage'
import { SlideGallery } from '@/components/case/slide-gallery'
import { ReadingProgress } from '@/components/common/reading-progress'
import { NotFoundPage } from './not-found'

/** Projects without a written study still sit in the homepage order. */
function neighbours(slug: string) {
  const inStudies = getAdjacentCaseStudies(slug)
  if (inStudies.prev) return inStudies
  const pages = featuredProjects.filter((p) => !p.external)
  const i = pages.findIndex((p) => p.slug === slug)
  if (i === -1) return { prev: undefined, next: undefined }
  return { prev: pages[(i - 1 + pages.length) % pages.length], next: pages[(i + 1) % pages.length] }
}

export function CaseStudyPage() {
  const { slug } = useParams<{ slug: string }>()
  const project = slug ? getProject(slug) : undefined
  if (!project) return <NotFoundPage />

  // Remounted per project, so the entrance and the 3D object start fresh.
  return <ProjectPage key={project.slug} project={project} />
}

function ProjectPage({ project }: { project: Project }) {
  const { study } = project
  const { prev, next } = neighbours(project.slug)
  const facts = study && [
    { label: 'Role', value: study.overview.team },
    { label: 'Platform', value: study.overview.platform },
    { label: 'Tools', value: study.overview.tools.join(', ') },
  ]

  return (
    <>
      <Seo title={project.title} description={study?.hook ?? project.tagline} path={`/work/${project.slug}`} />
      <ReadingProgress />

      <article>
        <header
          className="work"
          style={{ '--work-bg': project.toy?.ground, '--work-ink': project.toy?.ink } as React.CSSProperties}
        >
          <Container className="work__body grid gap-x-10 pb-12 pt-8 lg:min-h-[calc(100svh-4rem)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:pb-14">
            <div className="flex flex-col">
              <Link to="/#work" className="inline-flex w-fit items-center gap-2 py-2 font-semibold underline-offset-4 hover:underline">
                <ArrowLeft className="size-4" />
                All work
              </Link>
              <h1 className="display mt-8 overflow-hidden pb-[0.1em] text-[clamp(2.6rem,11vw,5rem)] lg:mt-auto lg:text-[clamp(3rem,5vw,5.25rem)]">
                <span className="cs-rise block" style={{ animationDelay: '0.1s' }}>
                  {project.title}
                </span>
              </h1>
              <p className="cs-fade mt-4 max-w-xl text-xl leading-snug sm:text-2xl" style={{ animationDelay: '0.24s' }}>
                {study?.hook ?? project.tagline}
              </p>
              <ul className="cs-fade mt-6 flex flex-wrap gap-2 lg:mb-auto" style={{ animationDelay: '0.32s' }}>
                {project.disciplines.map((d) => (
                  <li key={d}>
                    <Badge>{d}</Badge>
                  </li>
                ))}
              </ul>
              {project.external && (
                <Button asChild size="lg" className="mt-8 w-fit">
                  <a href={project.external} target="_blank" rel="noopener noreferrer">
                    Visit the live site
                    <ArrowUpRight />
                  </a>
                </Button>
              )}
            </div>
            <ProjectStage project={project} priority className="-mx-5 mt-6 h-[min(118vw,32rem)] sm:-mx-8 lg:mx-0 lg:mt-0 lg:h-auto lg:min-h-[30rem]" />
          </Container>
        </header>

        {study && facts && (
          <Container className="grid gap-x-16 gap-y-12 py-16 sm:py-24 lg:grid-cols-[1.6fr_1fr]">
            <div>
              <h2 className="display text-[clamp(2rem,4vw,3.25rem)] text-ink">Why I made it</h2>
              <div className="mt-6 flex max-w-[62ch] flex-col gap-4 text-lg text-ink-soft sm:text-xl">
                {study.problem.map((p) => (
                  <p key={p.slice(0, 28)}>{p}</p>
                ))}
              </div>
            </div>
            <dl className="flex flex-col gap-6 lg:pt-2">
              {facts.map((f) => (
                <div key={f.label}>
                  <dt className="text-ink-mute">{f.label}</dt>
                  <dd className="text-lg font-semibold leading-snug text-ink">{f.value}</dd>
                </div>
              ))}
            </dl>
          </Container>
        )}

        <SlideGallery slides={project.slides ?? []} projectTitle={project.title} slug={project.slug} />

        {prev && next && (
          <Container className="py-16 sm:py-24">
            <nav aria-label="More projects" className="grid gap-4 sm:grid-cols-2">
              <Neighbour project={prev} direction="prev" />
              <Neighbour project={next} direction="next" />
            </nav>
          </Container>
        )}
      </article>
    </>
  )
}

function Neighbour({ project, direction }: { project: Project; direction: 'prev' | 'next' }) {
  const isNext = direction === 'next'
  return (
    <ProjectLink
      project={project}
      className={`flex flex-col gap-10 rounded-xl p-6 transition-transform duration-300 hover:-translate-y-1 sm:p-8 ${isNext ? 'sm:items-end sm:text-right' : ''}`}
      style={{ background: project.toy?.ground, color: project.toy?.ink }}
    >
      <span className="inline-flex items-center gap-2 font-semibold">
        {!isNext && <ArrowLeft className="size-4" />}
        {isNext ? 'Next up' : 'Previous'}
        {isNext && <ArrowRight className="size-4" />}
      </span>
      <span className="display text-3xl sm:text-4xl">{project.title}</span>
    </ProjectLink>
  )
}
