import { useEffect, useRef, useState } from 'react'
import { animate, motion, useMotionValue, useReducedMotion } from 'framer-motion'
import { ArrowLeft, ArrowRight, Hand, Lock, Sparkles, Undo2 } from 'lucide-react'
import { Container } from '@/components/common/container'
import { SectionHeader } from '@/components/common/section-header'
import { stickers, wallpapers } from '@/data/likes'
import type { Sticker } from '@/types'
import { cn } from '@/lib/utils'

/** Sent to every sticker at once; the count makes each press a new command. */
interface Command {
  kind: 'shake' | 'tidy'
  n: number
}

interface DeskStickerProps {
  sticker: Sticker
  board: React.RefObject<HTMLDivElement | null>
  command: Command | null
  loose: boolean
}

let topLayer = 2

function DeskSticker({ sticker: s, board, command, loose }: DeskStickerProps) {
  const reduce = useReducedMotion()
  const el = useRef<HTMLDivElement>(null)
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const rotate = useMotionValue(s.r)
  const [layer, setLayer] = useState(2)

  useEffect(() => {
    const node = el.current
    const area = board.current
    if (!command || !node || !area) return
    let to = { x: 0, y: 0, r: s.r }
    if (command.kind === 'shake') {
      // Anywhere on the board, measured from this sticker's resting spot.
      to = {
        x: Math.random() * (area.clientWidth - node.offsetWidth) - node.offsetLeft,
        y: Math.random() * (area.clientHeight - node.offsetHeight) - node.offsetTop,
        r: (Math.random() - 0.5) * 70,
      }
    }
    const spring = reduce
      ? { duration: 0 }
      : { type: 'spring' as const, stiffness: 90 + Math.random() * 70, damping: 13 + Math.random() * 5 }
    const runs = [animate(x, to.x, spring), animate(y, to.y, spring), animate(rotate, to.r, spring)]
    return () => runs.forEach((r) => r.stop())
  }, [command, board, reduce, rotate, s.r, x, y])

  return (
    <motion.div
      ref={el}
      drag={loose}
      dragConstraints={board}
      dragElastic={0.12}
      dragTransition={{ power: 0.35, timeConstant: 220, bounceStiffness: 260, bounceDamping: 22 }}
      whileDrag={{ scale: 1.12 }}
      onPointerDown={() => setLayer((topLayer += 1))}
      className={cn('sticker absolute', loose ? 'cursor-grab active:cursor-grabbing' : 'pointer-events-none')}
      style={{
        left: `${s.x}%`,
        top: `${s.y}%`,
        width: `calc(${s.w}px * var(--sticker-scale))`,
        zIndex: layer,
        x,
        y,
        rotate,
      }}
    >
      <img
        src={s.src}
        alt={s.alt}
        width={s.iw}
        height={s.ih}
        draggable={false}
        loading="lazy"
        decoding="async"
        className={cn('block h-auto w-full select-none', s.kind === 'photo' && 'sticker--photo')}
        style={reduce ? undefined : { animationDuration: `${s.drift}s`, animationDelay: `${-s.drift / 2}s` }}
      />
    </motion.div>
  )
}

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
  const [command, setCommand] = useState<Command | null>(null)
  const [idle, setIdle] = useState(true)
  const [touch] = useState(() => window.matchMedia('(pointer: coarse)').matches)
  const [loose, setLoose] = useState(!touch)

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
  const run = (kind: Command['kind']) => setCommand((c) => ({ kind, n: (c?.n ?? 0) + 1 }))
  const pill =
    'inline-flex min-h-11 items-center gap-2 rounded-full border border-ink/25 px-4 font-semibold text-ink transition-colors hover:bg-ink hover:text-paper'

  return (
    <section id="likes" aria-labelledby="likes-title" className="scroll-mt-16">
      <Container className="flex flex-col gap-8 pb-10 pt-20 sm:pt-28 lg:flex-row lg:items-end lg:justify-between">
        <SectionHeader id="likes-title" title="Things I like" description="All loose. Throw them about." />
        <div className="flex flex-wrap items-center gap-2">
          {touch && (
            <button type="button" className={pill} aria-pressed={loose} onClick={() => setLoose((l) => !l)}>
              {loose ? <Lock className="size-4" /> : <Hand className="size-4" />}
              {loose ? 'Lock to scroll' : 'Unlock to drag'}
            </button>
          )}
          <button type="button" className={pill} onClick={() => run('shake')}>
            <Sparkles className="size-4" />
            Shake
          </button>
          <button type="button" className={pill} onClick={() => run('tidy')}>
            <Undo2 className="size-4" />
            Tidy up
          </button>
          <div className="flex items-center rounded-full border border-ink/25 text-ink">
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
        className="likes-board relative isolate h-[80svh] max-h-[900px] min-h-[560px] overflow-hidden"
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
        {stickers.map((s) => (
          <DeskSticker key={s.id} sticker={s} board={board} command={command} loose={loose} />
        ))}
      </div>
    </section>
  )
}
