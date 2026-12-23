import { memo, useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Hand, Lock, Sparkles, Undo2 } from 'lucide-react'
import { Container } from '@/components/common/container'
import { SectionHeader } from '@/components/common/section-header'
import { stickers, wallpapers } from '@/data/likes'
import { createDesk, type Desk } from '@/lib/desk'
import { prefersStill } from '@/lib/motion'
import { cn } from '@/lib/utils'

/** Only drawn once; from then on the desk moves these elements itself. */
const Pile = memo(function Pile() {
  return stickers.map((s) => (
    <div
      key={s.id}
      data-tilt={s.r}
      data-open={s.kind === 'box' ? 'false' : undefined}
      className="desk-sticker absolute"
      style={{
        left: `${s.x}%`,
        top: `${s.y}%`,
        width: `calc(${s.w}px * var(--sticker-scale))`,
        zIndex: 2,
        transform: `rotate(${s.r}deg)`,
      }}
    >
      <span className="drift block" style={{ animationDuration: `${s.drift}s`, animationDelay: `${-s.drift / 2}s` }}>
        {s.kind === 'box' && (
          <span aria-hidden className="matchbox__tray">
            {s.inside ? (
              <img src={s.inside} alt="" loading="lazy" decoding="async" draggable={false} className="matchbox__thing" />
            ) : (
              <span className="matchbox__matches" />
            )}
          </span>
        )}
        <img
          src={s.src}
          alt={s.alt}
          width={s.iw}
          height={s.ih}
          draggable={false}
          loading="lazy"
          decoding="async"
          className={cn('block h-auto w-full select-none', s.kind === 'photo' && 'sticker--photo', s.kind === 'box' && 'matchbox__sleeve')}
        />
      </span>
    </div>
  ))
})

/**
 * A desktop of things the owner likes: a wallpaper you can cycle and a pile of
 * stickers you can throw around, shake up, and tidy away.
 *
 * On touch the board starts locked, because a board full of draggable things
 * would otherwise swallow every attempt to scroll past it.
 */
export function Likes() {
  const board = useRef<HTMLDivElement>(null)
  const [wall, setWall] = useState(0)
  const desk = useRef<Desk | null>(null)
  const [idle, setIdle] = useState(true)
  const [touch] = useState(() => window.matchMedia('(pointer: coarse)').matches)
  const [loose, setLoose] = useState(!touch)
  const looseNow = useRef(loose)
  looseNow.current = loose

  useEffect(() => {
    if (!board.current) return
    desk.current = createDesk(board.current, () => looseNow.current, prefersStill())
    return () => desk.current?.dispose()
  }, [])

  useEffect(() => {
    if (!board.current) return
    const io = new IntersectionObserver(([entry]) => {
      setIdle(!entry.isIntersecting)
      if (!entry.isIntersecting && touch) setLoose(false)
    })
    io.observe(board.current)
    return () => io.disconnect()
  }, [touch])

  const cycle = (dir: 1 | -1) => setWall((w) => (w + dir + wallpapers.length) % wallpapers.length)
  const pill =
    'inline-flex min-h-11 items-center gap-2 rounded-full border border-ink/25 bg-card px-4 font-semibold text-ink transition-colors hover:bg-ink hover:text-paper'

  return (
    <section id="likes" aria-labelledby="likes-title" data-tone="sky" className="sheet scroll-mt-16">
      <Container className="flex flex-col gap-8 pb-10 pt-20 sm:pt-28 lg:flex-row lg:items-end lg:justify-between">
        <SectionHeader id="likes-title" title="Things I like" description="Go on, throw them around. The matchboxes open if you tap them." />
        <div className="flex flex-wrap items-center gap-2">
          {touch && (
            <button type="button" className={pill} aria-pressed={loose} onClick={() => setLoose((l) => !l)}>
              {loose ? <Lock className="size-4" /> : <Hand className="size-4" />}
              {loose ? 'Done' : 'Let me drag'}
            </button>
          )}
          <button type="button" className={pill} onClick={() => desk.current?.shake()}>
            <Sparkles className="size-4" />
            Shake
          </button>
          <button type="button" className={pill} onClick={() => desk.current?.tidy()}>
            <Undo2 className="size-4" />
            Tidy up
          </button>
          <div className="flex items-center rounded-full border border-ink/25 bg-card text-ink">
            <button
              type="button"
              aria-label="Previous wallpaper"
              onClick={() => cycle(-1)}
              className="grid size-11 place-items-center rounded-full transition-colors hover:bg-ink hover:text-paper"
            >
              <ArrowLeft className="size-4" />
            </button>
            <span className="px-1 text-sm" aria-live="polite">
              Wallpaper {wall + 1} of {wallpapers.length}
            </span>
            <button
              type="button"
              aria-label="Next wallpaper"
              onClick={() => cycle(1)}
              className="grid size-11 place-items-center rounded-full transition-colors hover:bg-ink hover:text-paper"
            >
              <ArrowRight className="size-4" />
            </button>
          </div>
        </div>
      </Container>

      <div
        ref={board}
        data-idle={idle}
        data-loose={loose}
        className="likes-board relative isolate border-y-[7px] border-[#1b191e] h-[80svh] max-h-[900px] min-h-[560px] overflow-hidden"
      >
        <div aria-hidden className="absolute inset-0 -z-10">
          {wallpapers.map((w, i) => (
            <img
              key={w.src}
              src={w.src}
              alt=""
              draggable={false}
              loading="lazy"
              decoding="async"
              className={cn(
                'absolute inset-0 size-full object-cover transition-opacity duration-500',
                i === wall || i === 0 ? 'opacity-100' : 'opacity-0',
              )}
              style={{ zIndex: i }}
            />
          ))}
        </div>
        <Pile />
      </div>
    </section>
  )
}
