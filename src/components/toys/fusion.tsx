import { useState } from 'react'
import { drag, nudge } from './drag'

const star = Array.from({ length: 12 }, (_, i) => {
  const r = i % 2 ? 46 : 88
  const a = (i / 12) * Math.PI * 2 + 0.2
  return [Math.cos(a) * r, Math.sin(a) * r]
})
/** Flat plan to the page, seen from above and to one side. */
const iso = ([x, y]: number[], z = 0) => [200 + (x - y) * 0.86, 218 + (x + y) * 0.5 - z]
const path = (pts: number[][]) => `M${pts.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L')}Z`

/** A sketch, and an arrow to pull it out of the page with. */
export function FusionToy() {
  const [up, setUp] = useState(38)
  const pull = (v: number) => setUp(Math.round(Math.max(0, Math.min(150, v))))
  const sides = star
    .map((p, i) => {
      const q = star[(i + 1) % star.length]
      return { d: path([iso(p), iso(q), iso(q, up), iso(p, up)]), depth: p[0] + p[1] + q[0] + q[1], tilt: Math.atan2(q[1] - p[1], q[0] - p[0]) }
    })
    .sort((a, b) => a.depth - b.depth)
  const tip = 218 - up

  return (
    <div data-stage className="toy-stage bg-[#dfe6ec]">
      <svg viewBox="0 0 400 300" className="absolute inset-0 size-full" aria-hidden>
        <g stroke="#b9c6d1" strokeWidth="1">
          {Array.from({ length: 13 }, (_, i) => (i - 6) * 30).map((v) => (
            <g key={v}>
              <path d={`M${iso([v, -180]).join(' ')}L${iso([v, 180]).join(' ')}`} />
              <path d={`M${iso([-180, v]).join(' ')}L${iso([180, v]).join(' ')}`} />
            </g>
          ))}
        </g>
        <path d={path(star.map((p) => iso(p)))} fill="#9cc7ea" stroke="#2f7fc1" strokeWidth="2" />
        {up > 0 && sides.map((s) => <path key={s.tilt} d={s.d} fill={`hsl(28 78% ${46 + Math.cos(s.tilt - 0.6) * 14}%)`} stroke="#1b191e" strokeWidth="1.600" strokeLinejoin="round" />)}
        <path d={path(star.map((p) => iso(p, up)))} fill={up ? '#f7b765' : 'none'} stroke="#1b191e" strokeWidth="1.800" strokeLinejoin="round" />
        <path d={`M200 ${tip}V${tip - 44}M200 ${tip - 60}l-9 18h18z`} stroke="#1767ad" strokeWidth="4" fill="#1767ad" />
      </svg>
      <button
        type="button"
        role="slider"
        aria-label="Extrude"
        aria-valuemin={0}
        aria-valuemax={150}
        aria-valuenow={up}
        aria-valuetext={`${up} mm`}
        className="absolute size-14 -translate-x-1/2 -translate-y-1/2 cursor-ns-resize touch-none rounded-full"
        style={{ left: '50%', top: `${((tip - 42) / 300) * 100}%` }}
        {...drag((_, y) => pull(218 - y * 300 - 42))}
        onKeyDown={nudge((dx, dy) => pull(up + (dx - dy) * 5))}
      />
      <span className="toy-note pointer-events-none" style={{ left: '57%', top: `${((tip - 52) / 300) * 100}%` }}>
        {up} mm
      </span>
      <p className="toy-note bottom-3 left-3">{up === 0 ? 'Flat. Pull the arrow.' : up > 140 ? 'That’s a lot of filament' : 'Pull the arrow'}</p>
    </div>
  )
}
