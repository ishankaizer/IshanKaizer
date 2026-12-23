import { useState } from 'react'
import { Section } from '@/components/common/section'
import { SectionHeader } from '@/components/common/section-header'
import { Pinned } from '@/components/common/pinned'
import { Blob, LightSwitch } from '@/components/three/hand-props'
import { philosophies } from '@/data/about'
import { cn } from '@/lib/utils'

/**
 * Two cards, one per medium, each with something on it to try. Picking a card keeps its own words and turns the
 * other one over to a photo of "the owner" at that medium. Words are the
 * resting side; the photo only shows while a card is picked, so nothing can
 * stay hidden.
 */
export function Apart() {
  const [active, setActive] = useState<number | null>(null)

  return (
    <Section id="apart" className="relative">
      <Pinned
        src="/stickers/blob-cry.webp"
        className="right-6 top-20 hidden w-24 sm:block lg:right-20 lg:top-28 lg:w-28"
        tilt={-8}
      />
      <SectionHeader title="What I do" description="Flip one, squish the other. That’s me on the card you’re not using." />

      <div className="mt-12 grid gap-5 md:grid-cols-2 md:gap-6">
        {philosophies.map((p, i) => {
          const other = philosophies[1 - i]
          const showPhoto = active === 1 - i
          return (
            <div
              key={p.label}
              role="group"
              aria-label={p.title}
              tabIndex={0}
              onPointerEnter={(e) => e.pointerType === 'mouse' && setActive(i)}
              onPointerLeave={(e) => e.pointerType === 'mouse' && setActive(null)}
              onClick={(e) => {
                // Mouse users already get this from hovering.
                if ((e.nativeEvent as PointerEvent).pointerType !== 'mouse') setActive(i)
              }}
              onFocus={(e) => e.currentTarget.matches(':focus-visible') && setActive(i)}
              onBlur={() => setActive(null)}
              className="turn block min-h-[34rem] rounded-xl"
            >
              <span className={cn('turn__inner block', showPhoto && 'is-on')}>
                <span
                  className={cn(
                    'turn__face flex h-full min-h-[34rem] flex-col rounded-xl p-7 transition-colors duration-300 sm:p-9',
                    active === i ? 'bg-brand text-white' : 'bg-card text-ink',
                  )}
                >
                  <span className="display block text-6xl sm:text-7xl">{p.title}</span>
                  <span className="-mx-7 my-2 block min-h-[17rem] flex-1 sm:-mx-9">{i ? <Blob /> : <LightSwitch />}</span>
                  <span className="block max-w-md text-lg leading-snug sm:text-xl">{p.text}</span>
                </span>
                <span aria-hidden={!showPhoto} className="turn__face turn__face--back absolute inset-0 block overflow-hidden rounded-xl">
                  <img
                    src={other.image.src}
                    alt={other.image.alt}
                    width={other.image.width}
                    height={other.image.height}
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                    className="size-full object-cover"
                  />
                </span>
              </span>
            </div>
          )
        })}
      </div>
    </Section>
  )
}
