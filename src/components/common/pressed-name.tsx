import { useEffect, useRef } from 'react'

const REST = 125
const PRESSED = 75

/**
 * The name, set wide, that gives like foam where the pointer presses on it:
 * each letter narrows with the font's width axis as the cursor comes close.
 * Letters only ever get narrower than the resting line, so it cannot overflow.
 */
export function PressedName({ lines, className }: { lines: string[]; className?: string }) {
  const root = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    const el = root.current
    if (!el || !window.matchMedia('(pointer: fine)').matches) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const letters = [...el.querySelectorAll<HTMLElement>('[data-letter]')]
    const width = letters.map(() => REST)
    let x = 0
    let y = 0
    let inside = false
    let frame = 0

    const render = () => {
      frame = 0
      const boxes = inside ? letters.map((l) => l.getBoundingClientRect()) : []
      let moving = false
      letters.forEach((letter, i) => {
        let goal = REST
        if (inside) {
          const b = boxes[i]
          const reach = b.height * 0.75
          const d = Math.hypot(x - (b.left + b.width / 2), (y - (b.top + b.height / 2)) * 0.9)
          goal = REST - (REST - PRESSED) * Math.max(0, 1 - d / reach) ** 1.2
        }
        const next = width[i] + (goal - width[i]) * 0.16
        if (Math.abs(goal - next) > 0.15) moving = true
        width[i] = Math.abs(goal - next) < 0.15 ? goal : next
        letter.style.fontStretch = `${width[i].toFixed(1)}%`
      })
      if (moving) frame = requestAnimationFrame(render)
    }
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(render)
    }
    const move = (e: PointerEvent) => {
      inside = true
      x = e.clientX
      y = e.clientY
      wake()
    }
    const leave = () => {
      inside = false
      wake()
    }
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', leave)
    return () => {
      cancelAnimationFrame(frame)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerleave', leave)
    }
  }, [])

  return (
    <h1 ref={root} aria-label={lines.join(' ')} className={className}>
      {lines.map((line) => (
        <span key={line} aria-hidden className="block w-fit whitespace-nowrap">
          {[...line].map((ch, i) => (
            <span key={i} data-letter>
              {ch}
            </span>
          ))}
        </span>
      ))}
    </h1>
  )
}
