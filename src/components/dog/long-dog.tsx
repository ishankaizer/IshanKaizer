import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { girthFor, measure, type Stretch } from './route'

/**
 * One very long quilted dog. His back end is in About, his head is in the
 * footer, and the rest of him is what holds the page together in between. Each
 * section gets its own quilt. He is only ever scenery: everything readable sits
 * on top of him, and he is hidden from assistive tech.
 */
export function LongDog() {
  const layer = useRef<HTMLDivElement>(null)
  const [dog, setDog] = useState<{ girth: number; width: number; runs: Stretch[] }>({ girth: 0, width: 0, runs: [] })
  const { pathname } = useLocation()

  useEffect(() => {
    const el = layer.current
    const page = el?.parentElement
    if (!el || !page) return
    let timer = 0
    const lay = () => {
      timer = 0
      const width = el.clientWidth
      setDog({ width, girth: girthFor(width), runs: measure(el) })
    }
    // Folding a receipt row open moves everything below it, him included.
    const ro = new ResizeObserver(() => {
      if (!timer) timer = window.setTimeout(lay, 60)
    })
    ro.observe(page)
    for (const part of document.querySelectorAll('[data-dog], .sheet')) ro.observe(part)
    lay()
    return () => {
      window.clearTimeout(timer)
      ro.disconnect()
    }
  }, [pathname])

  const { girth, width, runs } = dog
  return (
    <div ref={layer} aria-hidden className="long-dog">
      {runs.map(({ skin, top, height, d }) => (
        <svg key={skin} className="absolute left-0" style={{ top }} width={width} height={Math.ceil(height)} fill="none">
          <defs>
            <pattern id={`dog-${skin}`} width="230" height={230 * aspect[skin]} patternUnits="userSpaceOnUse" patternTransform={`scale(${girth / 150}) rotate(8)`}>
              <image href={`/print/${skin}.webp`} width="230.5" height={230 * aspect[skin] + 0.5} preserveAspectRatio="none" />
            </pattern>
          </defs>
          <path d={d} stroke="#1b191e" strokeOpacity="0.2" strokeWidth={girth} transform={`translate(${girth * 0.07} ${girth * 0.1})`} />
          <path d={d} className="long-dog__edge" strokeWidth={(girth * 157) / 150} />
          <path d={d} stroke={`url(#dog-${skin})`} strokeWidth={(girth * 143) / 150} />
          <path d={d} stroke="#fff3df" strokeOpacity="0.85" strokeWidth={Math.max(1.5, girth / 60)} strokeDasharray={`${girth / 14} ${girth / 18}`} />
        </svg>
      ))}
    </div>
  )
}

/** Height over width of each quilt tile. */
const aspect: Record<string, number> = {
  rays: 344 / 440,
  pinwheel: 1,
  spider: 1,
  indigo: 472 / 440,
  stars: 432 / 440,
  sunburst: 1,
  olive: 428 / 440,
}
