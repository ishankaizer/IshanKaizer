import { useEffect, useState } from 'react'
import { RotateCw, Undo2 } from 'lucide-react'
import { Intro } from '@/components/common/intro'
import { PressedName } from '@/components/common/pressed-name'
import { useStage } from '@/components/three/use-stage'
import { site } from '@/data/site'
import { cn } from '@/lib/utils'

/** The see-through window of /hero/polaroid.webp, in percent of the card. */
const WINDOW = { left: '3.3%', top: '15.55%', width: '90.7%', height: '69.3%' }

/**
 * Read synchronously so the very first paint already carries the overlay.
 * Deciding this in an effect painted the hero for one frame first, which read
 * as a glimpse of the page snapping into the intro.
 */
function shouldPlayIntro() {
  try {
    if (sessionStorage.getItem('introPlayed') === 'true') return false
  } catch {
    /* private mode, treat as first visit */
  }
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function Hero() {
  const [intro, setIntro] = useState(shouldPlayIntro)
  const [ready, setReady] = useState(() => !intro)
  const [moved, setMoved] = useState(false)
  const print = useStage(async (el, onLost) => {
    const { createPhotoCard } = await import('@/three/photo-card')
    return createPhotoCard(el, { onLost, onMoved: setMoved })
  })

  // Marked once the intro is not (or no longer) on screen, so a new tab plays
  // it and a refresh does not.
  useEffect(() => {
    if (intro) return
    try {
      sessionStorage.setItem('introPlayed', 'true')
    } catch {
      /* private mode, it simply plays again */
    }
  }, [intro])

  const finish = () => {
    setReady(true)
    setIntro(false)
  }

  const tool = 'inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-ink transition-colors hover:bg-ink hover:text-paper'

  return (
    <section
      id="hero"
      data-tone="paper"
      data-hero-ready={ready ? 'true' : 'false'}
      className={cn('sheet overflow-hidden', intro && 'hero-intro')}
    >
      {intro && <Intro onReveal={() => setReady(true)} onDone={finish} />}

      <div className="relative mx-auto flex max-w-[1680px] flex-col px-5 pb-10 pt-6 sm:px-8 lg:min-h-[min(calc(100svh-4rem),62rem)] lg:justify-between lg:px-12 lg:pb-14 lg:pt-[7vh]">
        <PressedName
          lines={site.name.split(' ')}
          className="hero-stagger display text-[clamp(4.4rem,24.5vw,8.5rem)] leading-[0.8] tracking-[-0.045em] text-ink sm:text-[clamp(8rem,16.4vw,17.25rem)]"
        />

        {/* The photo sits over the end of the name, so its shadow falls on the
            type. Dragging, peeling and flipping all happen on this canvas. */}
        <div
          className="hero-stagger relative -mx-5 -mt-8 h-[118vw] max-h-[38rem] sm:mx-0 lg:absolute lg:inset-y-0 lg:right-0 lg:mt-0 lg:h-auto lg:max-h-none lg:w-[52%]"
          style={{ transitionDelay: '0.12s' }}
        >
          <div data-ready={print.ready} aria-hidden={print.ready} className="stage-flat absolute inset-0 grid place-items-center">
            <div className="polaroid relative w-[min(60%,24rem)]">
              <div className="absolute overflow-hidden bg-[#141210]" style={WINDOW}>
                <img
                  src="/hero/fig-01.webp"
                  alt="Ishan Kaizer, smiling, in a bar with a chalkboard menu"
                  width={1000}
                  height={1315}
                  fetchPriority="high"
                  decoding="async"
                  className="size-full object-cover object-top"
                />
              </div>
              <img src="/hero/polaroid.webp" alt="" width={818} height={1074} decoding="async" className="relative block h-auto w-full" />
            </div>
          </div>
          <canvas
            ref={print.canvas}
            data-ready={print.ready}
            data-cursor="grow"
            role="img"
            aria-label="A framed photo of Ishan covered in stickers. The stickers can be dragged around and the frame turned over."
            className="stage-canvas absolute inset-0"
          />
          {print.ready && (
            <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-center justify-center gap-2 px-5">
              <button type="button" className={tool} onClick={() => print.stage?.flip()}>
                <RotateCw className="size-4" />
                Turn it over
              </button>
              {moved ? (
                <button type="button" className={tool} onClick={() => print.stage?.reset()}>
                  <Undo2 className="size-4" />
                  Put the stickers back
                </button>
              ) : (
                <p className="px-2 py-2 text-sm text-ink">The stickers peel off.</p>
              )}
            </div>
          )}
        </div>

        <div className="hero-stagger relative z-10 mt-8 max-w-[27rem] lg:mt-10" style={{ transitionDelay: '0.2s' }}>
          <p className="text-xl leading-snug text-ink sm:text-2xl">
            I design products, apps and brands, and I build some of them too. Based in {site.location}.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
            <a
              href="#work"
              className="inline-flex items-center rounded-full bg-ink px-7 py-3.5 font-semibold text-paper transition-[background-color,transform] hover:bg-brand hover:text-white active:scale-[0.97]"
            >
              See my work
            </a>
            <a
              href={site.resumeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="py-3 font-semibold text-ink underline decoration-2 underline-offset-4 transition-colors hover:text-brand-strong"
            >
              Résumé
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
