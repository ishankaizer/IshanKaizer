import { useEffect, useRef } from 'react'

const INTERACTIVE = 'a, button, [role="button"], [data-cursor="grow"], .cursor-grab, input, textarea, select, label'

/**
 * A two-part cursor: a dot that sits exactly where the pointer is, and a ring
 * that trails it and grows over anything you can use. The dot never lags, so
 * aiming feels as direct as the system cursor, and the loop sleeps as soon as
 * the ring has caught up. Fine pointers only.
 */
export function CustomCursor() {
  const ringRef = useRef<HTMLDivElement>(null)
  const dotRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const ring = ringRef.current
    const dot = dotRef.current
    if (!ring || !dot || !window.matchMedia('(pointer: fine)').matches) return
    const root = document.documentElement
    root.classList.add('has-custom-cursor')

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let x = 0
    let y = 0
    let rx = 0
    let ry = 0
    let frame = 0
    let last = 0
    let seen = false

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const k = reduce ? 1 : 1 - Math.exp(-16 * dt)
      rx += (x - rx) * k
      ry += (y - ry) * k
      ring.style.transform = `translate3d(${rx}px, ${ry}px, 0) translate(-50%, -50%)`
      frame = Math.abs(x - rx) + Math.abs(y - ry) > 0.1 ? requestAnimationFrame(render) : 0
    }
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      x = e.clientX
      y = e.clientY
      if (!seen) {
        rx = x
        ry = y
        seen = true
      }
      dot.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`
      ring.style.opacity = dot.style.opacity = '1'
      ring.dataset.hover = (e.target as Element | null)?.closest?.(INTERACTIVE) ? 'true' : 'false'
      if (!frame) {
        last = performance.now()
        frame = requestAnimationFrame(render)
      }
    }
    const leave = () => {
      ring.style.opacity = dot.style.opacity = '0'
    }
    const down = () => (ring.dataset.down = 'true')
    const up = () => (ring.dataset.down = 'false')

    window.addEventListener('pointermove', move, { passive: true })
    document.addEventListener('mouseleave', leave)
    window.addEventListener('pointerdown', down)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', move)
      document.removeEventListener('mouseleave', leave)
      window.removeEventListener('pointerdown', down)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      root.classList.remove('has-custom-cursor')
    }
  }, [])

  return (
    <>
      <div ref={ringRef} className="cursor-ring" aria-hidden style={{ opacity: 0 }} />
      <div ref={dotRef} className="cursor-dot" aria-hidden style={{ opacity: 0 }} />
    </>
  )
}
