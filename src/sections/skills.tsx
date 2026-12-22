import { useState } from 'react'
import { Section } from '@/components/common/section'
import { SectionHeader } from '@/components/common/section-header'
import { Pinned } from '@/components/common/pinned'
import { tools } from '@/data/about'
import { caseStudies } from '@/data/projects'

/** Which projects a tool was used on, read straight from the case studies. */
const filed = (label: string) => caseStudies.filter((p) => p.study?.overview.tools.includes(label))

/**
 * The toolkit as a desk of folders. A folder whose tool was used on a project
 * here has that work inside: reach for it and the covers slide out.
 */
export function Skills() {
  const [open, setOpen] = useState<string | null>(null)
  return (
    <Section id="skills" band className="relative">
      <Pinned
        src="/stickers/blob-hat.webp"
        className="right-8 top-24 hidden w-24 sm:block lg:right-24 lg:top-28 lg:w-28"
        tilt={10}
      />
      <Pinned
        src="/stickers/flip-phone.webp"
        className="bottom-12 left-4 hidden w-16 lg:block xl:left-14 xl:w-24"
        tilt={-12}
      />
      <SectionHeader title="Folders I live in" />

      <ul className="mt-16 flex flex-wrap justify-center gap-x-6 gap-y-12 sm:mt-20 sm:gap-x-10 lg:gap-x-12 lg:gap-y-16">
        {tools.map((tool) => {
          const work = filed(tool.label)
          const names = work.map((p) => p.title).join(', ')
          const icon = (
            <img
              src={tool.icon}
              alt=""
              width={tool.width}
              height={tool.height}
              loading="lazy"
              decoding="async"
              draggable={false}
              className="folder__icon block h-auto w-full"
            />
          )
          return (
            <li key={tool.label} className="w-[27%] max-w-[176px] text-center sm:w-[20%] lg:w-[12.5%]">
              {work.length ? (
                <button
                  type="button"
                  data-open={open === tool.label}
                  onClick={() => setOpen((o) => (o === tool.label ? null : tool.label))}
                  onBlur={() => setOpen(null)}
                  className="folder block w-full"
                >
                  <span className="relative block">
                    {work.slice(0, 3).map((p, i, all) => {
                      const k = i - (all.length - 1) / 2
                      return (
                        <img
                          key={p.slug}
                          src={p.cover}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          className="folder__sheet"
                          style={{ '--fan-x': `${k * 34}%`, '--fan-r': `${k * 9}deg` } as React.CSSProperties}
                        />
                      )
                    })}
                    {icon}
                  </span>
                  <span className="mt-3 block font-semibold text-ink sm:text-lg">{tool.label}</span>
                  <span className="mt-0.5 block text-sm leading-tight text-ink-mute">{names}</span>
                </button>
              ) : (
                <div>
                  <span className="relative block">{icon}</span>
                  <span className="mt-3 block font-semibold text-ink sm:text-lg">{tool.label}</span>
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </Section>
  )
}
