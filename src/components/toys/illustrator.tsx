import { useState } from 'react'
import { drag, nudge } from './drag'

interface Anchor {
  x: number
  y: number
  /** The handle ahead of it. The one behind mirrors it. */
  hx: number
  hy: number
}

const fish: Anchor[] = [
  { x: 70, y: 150, hx: 10, hy: -62 },
  { x: 180, y: 78, hx: 62, hy: 4 },
  { x: 290, y: 146, hx: 24, hy: 8 },
  { x: 186, y: 224, hx: -64, hy: 2 },
]

/** A fish made of four points. Go on, ruin it. */
export function IllustratorToy() {
  const [pts, setPts] = useState(fish)
  const change = (i: number, to: Partial<Anchor>) => setPts((all) => all.map((p, k) => (k === i ? { ...p, ...to } : p)))
  const d =
    pts
      .map((p, i) => {
        const q = pts[(i + 1) % pts.length]
        return `${i ? '' : `M${p.x} ${p.y}`}C${p.x + p.hx} ${p.y + p.hy} ${q.x - q.hx} ${q.y - q.hy} ${q.x} ${q.y}`
      })
      .join('') + 'Z'
  const tail = pts[2]
  const nose = pts[0]
  const spot = { left: (x: number) => `${(x / 400) * 100}%`, top: (y: number) => `${(y / 300) * 100}%` }
  const grip = 'absolute grid size-11 -translate-x-1/2 -translate-y-1/2 touch-none cursor-move place-items-center'

  return (
    <div data-stage className="toy-stage bg-[#fffdf8]">
      <svg viewBox="0 0 400 300" className="absolute inset-0 size-full" aria-hidden>
        <path d={`M${tail.x - 8} ${tail.y}l74 -48q-18 48 0 96z`} fill="#f7c62f" stroke="#1b191e" strokeWidth="3" strokeLinejoin="round" />
        <path d={d} fill="#e2553c" stroke="#1b191e" strokeWidth="3" />
        <circle cx={nose.x + 46} cy={nose.y - 14} r="13" fill="#fff" stroke="#1b191e" strokeWidth="3" />
        <circle cx={nose.x + 42} cy={nose.y - 13} r="6" fill="#1b191e" />
        <path d={d} fill="none" stroke="#2f7fff" strokeWidth="1.500" />
        {pts.map((p, i) => (
          <path key={i} d={`M${p.x - p.hx} ${p.y - p.hy}L${p.x + p.hx} ${p.y + p.hy}`} stroke="#2f7fff" strokeWidth="1.500" />
        ))}
      </svg>
      {pts.map((p, i) => (
        <span key={i}>
          {[1, -1].map((s) => (
            <button
              key={s}
              type="button"
              aria-label={`Curve handle ${i + 1}${s > 0 ? 'a' : 'b'}`}
              className={grip}
              style={{ left: spot.left(p.x + p.hx * s), top: spot.top(p.y + p.hy * s) }}
              {...drag((x, y) => change(i, { hx: (x * 400 - p.x) * s, hy: (y * 300 - p.y) * s }))}
              onKeyDown={nudge((dx, dy) => change(i, { hx: p.hx + dx * 6 * s, hy: p.hy + dy * 6 * s }))}
            >
              <span className="size-2.5 rounded-full bg-[#2f7fff]" />
            </button>
          ))}
          <button
            type="button"
            aria-label={`Point ${i + 1}`}
            className={grip}
            style={{ left: spot.left(p.x), top: spot.top(p.y) }}
            {...drag((x, y) => change(i, { x: x * 400, y: y * 300 }))}
            onKeyDown={nudge((dx, dy) => change(i, { x: p.x + dx * 6, y: p.y + dy * 6 }))}
          >
            <span className="size-3 border-2 border-[#2f7fff] bg-white" />
          </button>
        </span>
      ))}
      {pts !== fish && (
        <button type="button" className="toy-button absolute bottom-3 right-3" onClick={() => setPts(fish)}>
          Fix the fish
        </button>
      )}
    </div>
  )
}
