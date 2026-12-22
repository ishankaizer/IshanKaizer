import { useEffect, useRef, useState } from 'react'
import { AlbumCover } from '@/components/common/album-cover'
import { Container } from '@/components/common/container'
import { music } from '@/data/music'

const DRIFT = 34 // px a second when nobody is touching it

const listen = (title: string, artist: string) =>
  `https://open.spotify.com/search/${encodeURIComponent(`${title} ${artist.split(',')[0]}`)}`

/**
 * An endless shelf of records. It drifts on its own, can be flicked with a
 * pointer, and only ever mounts the dozen or so sleeves that are on screen:
 * the shelf slides, and sleeves are recycled from one end to the other.
 */
export function Music() {
  const shelf = useRef<HTMLDivElement>(null)
  const track = useRef<HTMLUListElement>(null)
  const [view, setView] = useState({ first: 0, count: 8, size: 288 })

  useEffect(() => {
    const el = shelf.current
    const row = track.current
    if (!el || !row) return
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let size = 288
    let first = 0
    let offset = 0
    let speed = still ? 0 : DRIFT
    let frame = 0
    let last = 0
    let visible = false
    let hover = false
    let held: { id: number; x: number; at: number; moved: number } | null = null

    const paint = () => {
      row.style.transform = `translate3d(${-offset}px, 0, 0)`
      const next = Math.floor(offset / size) - 1
      if (next !== first) {
        first = next
        setView((v) => ({ ...v, first: next }))
      }
    }
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (!held) {
        const cruise = still || hover ? 0 : DRIFT
        speed += (cruise - speed) * (1 - Math.exp(-2.4 * dt))
        offset += speed * dt
      }
      paint()
      frame = visible ? requestAnimationFrame(tick) : 0
    }
    const measure = () => {
      size = window.innerWidth < 640 ? 232 : 304
      setView((v) => ({ ...v, size, count: Math.ceil(el.clientWidth / size) + 3 }))
      paint()
    }
    measure()

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible && !frame) {
        last = performance.now()
        frame = requestAnimationFrame(tick)
      }
    })
    io.observe(el)
    const ro = new ResizeObserver(measure)
    ro.observe(el)

    const down = (e: PointerEvent) => {
      if (e.button !== 0) return
      held = { id: e.pointerId, x: e.clientX, at: performance.now(), moved: 0 }
      speed = 0
    }
    const move = (e: PointerEvent) => {
      if (!held || held.id !== e.pointerId) return
      const dx = e.clientX - held.x
      held.moved += Math.abs(dx)
      if (held.moved > 6 && !el.hasPointerCapture(e.pointerId)) el.setPointerCapture(e.pointerId)
      const now = performance.now()
      speed = speed * 0.5 - ((dx / Math.max(8, now - held.at)) * 1000) * 0.5
      held.x = e.clientX
      held.at = now
      offset -= dx
    }
    let swallow = false
    const up = (e: PointerEvent) => {
      if (!held || held.id !== e.pointerId) return
      swallow = held.moved > 6
      if (performance.now() - held.at > 90 || still) speed = 0
      speed = Math.max(-3200, Math.min(3200, speed))
      held = null
      window.setTimeout(() => (swallow = false))
    }
    // A flick that ends on a sleeve is not a click on it.
    const click = (e: MouseEvent) => {
      if (swallow) e.preventDefault()
    }
    const enter = (e: PointerEvent) => (hover = e.pointerType === 'mouse')
    const leave = () => (hover = false)
    const focus = (e: FocusEvent) => (hover = (e.target as Element).matches(':focus-visible'))
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)
    el.addEventListener('click', click, true)
    el.addEventListener('pointerenter', enter)
    el.addEventListener('pointerleave', leave)
    el.addEventListener('focusin', focus)
    el.addEventListener('focusout', leave)
    return () => {
      cancelAnimationFrame(frame)
      visible = false
      io.disconnect()
      ro.disconnect()
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
      el.removeEventListener('click', click, true)
      el.removeEventListener('pointerenter', enter)
      el.removeEventListener('pointerleave', leave)
      el.removeEventListener('focusin', focus)
      el.removeEventListener('focusout', leave)
    }
  }, [])

  const n = music.tracks.length
  return (
    <section id="music" aria-labelledby="music-title" className="overflow-hidden bg-paper-2 py-20 sm:py-28">
      <Container>
        <h2 id="music-title" className="display max-w-[17ch] text-[clamp(2.2rem,5vw,4.2rem)] text-ink">
          {music.caption}
        </h2>
        <p className="mt-4 text-lg text-ink-soft">Flick through the shelf. Pick a record to play it on Spotify.</p>
      </Container>

      <div ref={shelf} className="mt-12 cursor-grab touch-pan-y select-none active:cursor-grabbing">
        <ul ref={track} className="relative will-change-transform" style={{ height: view.size + 60 }}>
          {Array.from({ length: view.count }, (_, k) => {
            const at = view.first + k
            const t = music.tracks[((at % n) + n) % n]
            return (
              <li key={at} className="absolute top-0" style={{ left: at * view.size, width: view.size - 44 }}>
                <a
                  href={listen(t.title, t.artist)}
                  target="_blank"
                  rel="noopener noreferrer"
                  draggable={false}
                  className="record block"
                >
                  <span className="relative block">
                    <span aria-hidden className="record__disc" />
                    <AlbumCover title={t.title} src={t.cover} className="record__sleeve" />
                  </span>
                  <span className="mt-3 block truncate font-semibold text-ink">{t.title}</span>
                  <span className="block truncate text-sm text-ink-mute">{t.artist}</span>
                </a>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
