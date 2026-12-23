import { sound } from '@/lib/sound'
import { clamp } from './spring'

/**
 * Lets a mouse pick `el` up and leave it somewhere else, with a short glide
 * when it is let go. Returns the cleanup.
 */
export function toss(el: HTMLElement, tilt: number) {
  let x = 0
  let y = 0
  let vx = 0
  let vy = 0
  let at = 0
  let frame = 0
  let held: number | null = null

  const paint = () => {
    el.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${held === null ? tilt : tilt * 0.3}deg) scale(${held === null ? 1 : 1.08})`
  }
  const glide = (now: number) => {
    const dt = Math.min(0.034, (now - at) / 1000)
    at = now
    x += vx * dt
    y += vy * dt
    const drag = Math.exp(-7 * dt)
    vx *= drag
    vy *= drag
    paint()
    frame = Math.hypot(vx, vy) > 6 ? requestAnimationFrame(glide) : 0
  }
  const down = (e: PointerEvent) => {
    if (e.button !== 0 || e.pointerType !== 'mouse') return
    cancelAnimationFrame(frame)
    held = e.pointerId
    vx = vy = 0
    at = performance.now()
    el.setPointerCapture(e.pointerId)
    el.style.zIndex = '30'
    sound('peel')
    paint()
  }
  const move = (e: PointerEvent) => {
    if (held !== e.pointerId) return
    const now = performance.now()
    const gap = Math.max(8, now - at) / 1000
    at = now
    x += e.movementX
    y += e.movementY
    vx = vx * 0.5 + clamp(e.movementX / gap, -2400, 2400) * 0.5
    vy = vy * 0.5 + clamp(e.movementY / gap, -2400, 2400) * 0.5
    paint()
  }
  const up = (e: PointerEvent) => {
    if (held !== e.pointerId) return
    held = null
    el.style.zIndex = ''
    sound('pop')
    paint()
    if (performance.now() - at < 90) {
      at = performance.now()
      frame = requestAnimationFrame(glide)
    }
  }
  el.addEventListener('pointerdown', down)
  el.addEventListener('pointermove', move)
  el.addEventListener('pointerup', up)
  el.addEventListener('pointercancel', up)
  return () => {
    cancelAnimationFrame(frame)
    el.removeEventListener('pointerdown', down)
    el.removeEventListener('pointermove', move)
    el.removeEventListener('pointerup', up)
    el.removeEventListener('pointercancel', up)
  }
}
