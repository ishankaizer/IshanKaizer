import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { ProjectLink } from '@/components/common/project-link'
import { Section } from '@/components/common/section'
import { SectionHeader } from '@/components/common/section-header'
import { tools } from '@/data/about'
import { caseStudies } from '@/data/projects'
import { prefersStill } from '@/lib/motion'
import { sound } from '@/lib/sound'

const Toy = lazy(() => import('@/components/toys'))

/** Which projects a tool was used on, read straight from the case studies. */
const filed = (label: string) => caseStudies.filter((p) => p.study?.overview.tools.includes(label))

/**
 * The toolkit as a desk of folders. One is always open, with its contents out
 * on a sheet above: a small working piece of that program to play with, and
 * the projects it was used on.
 */
export function Skills() {
  const [open, setOpen] = useState(0)
  const [near, setNear] = useState(false)
  const sheet = useRef<HTMLDivElement>(null)
  const from = useRef<DOMRect | null>(null)
  const tool = tools[open]
  const work = filed(tool.label)

  useEffect(() => {
    const el = sheet.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: '500px 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  // The sheet comes up out of the folder that was picked.
  useLayoutEffect(() => {
    const el = sheet.current
    const start = from.current
    from.current = null
    if (!el || !start || prefersStill()) return
    const end = el.getBoundingClientRect()
    const x = start.left + start.width / 2 - (end.left + end.width / 2)
    const y = start.top + start.height * 0.4 - (end.top + end.height / 2)
    el.animate(
      [
        { transform: `translate(${x}px, ${y}px) rotate(-7deg) scale(${(start.width * 0.8) / end.width})`, opacity: 0.6 },
        { transform: `translate(${x * 0.35}px, ${y * 0.5 - 40}px) rotate(3deg) scale(0.72)`, opacity: 1, offset: 0.45 },
        { transform: 'none', opacity: 1 },
      ],
      { duration: 520, easing: 'cubic-bezier(0.2, 0.9, 0.3, 1)' },
    )
  }, [open])

  const pick = (i: number, folder: HTMLElement) => {
    if (i === open) return
    from.current = folder.getBoundingClientRect()
    setOpen(i)
    sound('paper')
    // On a phone the sheet can be off the top of the screen by now.
    if ((sheet.current?.getBoundingClientRect().top ?? 0) < 64) {
      window.setTimeout(() => sheet.current?.scrollIntoView({ block: 'start', behavior: prefersStill() ? 'auto' : 'smooth' }), 120)
    }
  }

  return (
    <Section id="skills" tone="leaf">
      <SectionHeader title="Folders I live in" description="Open one. There’s something to play with in each." />

      <div ref={sheet} data-dog="cross" className="leaflet relative z-[2] mt-10 grid scroll-mt-20 gap-6 rounded-xl p-3 sm:mt-14 sm:p-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] lg:gap-10">
        <div className="relative aspect-[4/3] overflow-hidden rounded-lg border-[3px] border-[#1b191e] bg-[#e6e2d6]">
          {near && (
            <Suspense fallback={null}>
              <Toy key={tool.label} tool={tool.label} />
            </Suspense>
          )}
        </div>
        <div className="flex min-h-[17.5rem] min-w-0 flex-col px-2 pb-3 lg:min-h-[24rem] lg:py-4 lg:pr-4" aria-live="polite">
          <h3 className="display text-[clamp(2rem,4vw,3.2rem)]">{tool.label}</h3>
          <p className="mt-3 max-w-[34ch] text-lg leading-snug text-ink-soft sm:text-xl">{tool.line}</p>
          {work.length > 0 && (
            <div className="mt-6 lg:mt-auto">
              <p className="font-semibold">I used it on</p>
              <ul className="mt-2 flex gap-3 overflow-x-auto pb-1 pt-1 lg:flex-wrap">
                {work.map((p) => (
                  <li key={p.slug} className="shrink-0">
                    <ProjectLink project={p} className="filed group">
                      <img src={p.cover} alt="" loading="lazy" decoding="async" className="aspect-[4/3] w-full object-cover" />
                      <span className="flex items-center justify-between gap-1 px-2 py-1.5 text-sm font-semibold leading-tight">
                        {p.title}
                        <ArrowUpRight aria-hidden className="size-4 shrink-0" />
                      </span>
                    </ProjectLink>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      <ul className="mt-10 grid grid-cols-4 gap-x-3 gap-y-5 sm:grid-cols-6 sm:gap-x-6 lg:mt-14 lg:gap-x-9 lg:gap-y-8">
        {tools.map((t, i) => (
          <li key={t.label} className="text-center">
            <button type="button" aria-pressed={i === open} data-open={i === open} onClick={(e) => pick(i, e.currentTarget)} className="folder block w-full">
              <span className="relative block">
                <span aria-hidden className="folder__page" />
                <span aria-hidden className="folder__page folder__page--two" />
                <img
                  src={t.icon}
                  alt=""
                  width={t.width}
                  height={t.height}
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                  className="folder__icon block h-auto w-full"
                />
              </span>
              <span className="folder__name">{t.label}</span>
            </button>
          </li>
        ))}
      </ul>
    </Section>
  )
}
