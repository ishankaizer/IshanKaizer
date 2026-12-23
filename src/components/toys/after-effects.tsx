import { useState } from 'react'
import { drag, nudge } from './drag'

/** The curve decides how the ball feels. Handles can overshoot. */
export function AfterEffectsToy() {
  const [c, setC] = useState([0.7, 0, 0.2, 1.35])
  // The graph sits in the left half, with room above and below for overshoot.
  const px = (x: number) => 40 + x * 190
  const py = (y: number) => 226 - y * 150
  const set = (i: number, x: number, y: number) =>
    setC((old) => {
      const next = [...old]
      next[i] = Math.min(1, Math.max(0, x))
      next[i + 1] = Math.min(1.45, Math.max(-0.42, y))
      return next
    })
  const curve = `cubic-bezier(${c.map((v) => v.toFixed(2)).join(', ')})`

  return (
    <div data-stage className="toy-stage bg-[#26242b]">
      <svg viewBox="0 0 400 300" className="absolute inset-0 size-full" aria-hidden>
        <path d={`M40 76H230M40 226H230M40 76V226M230 76V226M135 76V226M40 151H230`} stroke="#4c4854" strokeWidth="1.500" />
        <path d={`M40 226L${px(c[0])} ${py(c[1])}M230 76L${px(c[2])} ${py(c[3])}`} stroke="#ffd35c" strokeWidth="1.500" />
        <path d={`M40 226C${px(c[0])} ${py(c[1])} ${px(c[2])} ${py(c[3])} 230 76`} fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
        <path d="M318 40V260" stroke="#4c4854" strokeWidth="1.500" strokeDasharray="4 5" />
      </svg>
      {[0, 2].map((i) => (
        <button
          key={i}
          type="button"
          aria-label={i ? 'Ease out handle' : 'Ease in handle'}
          className="absolute grid size-12 -translate-x-1/2 -translate-y-1/2 cursor-move touch-none place-items-center"
          style={{ left: `${(px(c[i]) / 400) * 100}%`, top: `${(py(c[i + 1]) / 300) * 100}%` }}
          {...drag((x, y) => set(i, (x * 400 - 40) / 190, (226 - y * 300) / 150))}
          onKeyDown={nudge((dx, dy) => set(i, c[i] + dx * 0.05, c[i + 1] - dy * 0.05))}
        >
          <span className="size-4 rounded-full bg-[#ffd35c]" />
        </button>
      ))}
      <span key={curve} className="toy-ball" style={{ animationTimingFunction: curve }} aria-hidden />
      <p className="toy-note bottom-3 left-3">{c[3] > 1.1 || c[1] < -0.1 ? 'Now it’s got some life' : 'Pull the yellow dots'}</p>
    </div>
  )
}
