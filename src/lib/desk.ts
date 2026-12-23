import { sound } from '@/lib/sound'
import { clamp } from './spring'

interface Body {
  el: HTMLElement
  tilt: number
  x: number
  y: number
  r: number
  vx: number
  vy: number
  vr: number
  /** Lifts a little while it is held. */
  size: number
  goal: { x: number; y: number; r: number; k: number; c: number } | null
}

export interface Desk {
  shake: () => void
  tidy: () => void
  dispose: () => void
}

/**
 * Moves every sticker on the board from one loop. Things can be picked up and
 * thrown, slow down like paper on a desk, and knock against the edges. The
 * loop sleeps as soon as nothing is moving.
 */
export function createDesk(board: HTMLElement, isLoose: () => boolean, still: boolean): Desk {
  const bodies: Body[] = [...board.querySelectorAll<HTMLElement>('[data-tilt]')].map((el) => {
    const tilt = Number(el.dataset.tilt)
    return { el, tilt, x: 0, y: 0, r: tilt, vx: 0, vy: 0, vr: 0, size: 1, goal: null }
  })
  let held: { body: Body; id: number; at: number; far: number } | null = null
  let top = 2
  let frame = 0
  let last = 0

  /** How far a sticker may travel from its resting spot. */
  const range = ({ el }: Body) => ({
    left: -el.offsetLeft,
    right: board.clientWidth - el.offsetWidth - el.offsetLeft,
    up: -el.offsetTop,
    down: board.clientHeight - el.offsetHeight - el.offsetTop,
  })
  const paint = (b: Body) => {
    b.el.style.transform = `translate3d(${b.x.toFixed(2)}px, ${b.y.toFixed(2)}px, 0) rotate(${b.r.toFixed(2)}deg) scale(${b.size.toFixed(3)})`
  }

  const step = (b: Body, dt: number) => {
    const inHand = held?.body === b
    const size = inHand ? 1.12 : 1
    b.size += (size - b.size) * (1 - Math.exp(-18 * dt))
    let moving = Math.abs(size - b.size) > 0.002
    if (inHand) return true
    if (b.goal) {
      const { x, y, r, k, c } = b.goal
      for (let i = 0; i < 4; i++) {
        const h = dt / 4
        b.vx += ((x - b.x) * k - b.vx * c) * h
        b.vy += ((y - b.y) * k - b.vy * c) * h
        b.vr += ((r - b.r) * k - b.vr * c) * h
        b.x += b.vx * h
        b.y += b.vy * h
        b.r += b.vr * h
      }
      if (Math.abs(b.vx) + Math.abs(b.vy) + Math.abs(b.vr) > 0.6 || Math.abs(x - b.x) + Math.abs(y - b.y) > 0.4) moving = true
      else {
        b.x = x
        b.y = y
        b.r = r
        b.goal = null
        b.vx = b.vy = b.vr = 0
      }
    } else if (Math.hypot(b.vx, b.vy) > 4 || Math.abs(b.vr) > 2) {
      const drag = Math.exp(-3.4 * dt)
      b.x += b.vx * dt
      b.y += b.vy * dt
      b.r += b.vr * dt
      b.vx *= drag
      b.vy *= drag
      b.vr *= drag
      const edge = range(b)
      if (b.x < edge.left || b.x > edge.right) {
        b.x = clamp(b.x, edge.left, edge.right)
        b.vx *= -0.45
        b.vr = -b.vr * 0.6
      }
      if (b.y < edge.up || b.y > edge.down) {
        b.y = clamp(b.y, edge.up, edge.down)
        b.vy *= -0.45
        b.vr = -b.vr * 0.6
      }
      moving = true
    }
    return moving
  }

  const loop = (now: number) => {
    const dt = Math.min(0.034, (now - last) / 1000)
    last = now
    let busy = false
    for (const b of bodies) {
      if (b.size === 1 && !b.goal && !b.vx && !b.vy && !b.vr && held?.body !== b) continue
      if (step(b, dt)) busy = true
      else {
        b.size = 1
        b.vx = b.vy = b.vr = 0
      }
      paint(b)
    }
    frame = busy ? requestAnimationFrame(loop) : 0
  }
  const wake = () => {
    if (frame) return
    last = performance.now()
    frame = requestAnimationFrame(loop)
  }

  const down = (e: PointerEvent) => {
    if (e.button !== 0 || held || !isLoose()) return
    const el = (e.target as Element).closest<HTMLElement>('[data-tilt]')
    const body = bodies.find((b) => b.el === el)
    if (!body) return
    held = { body, id: e.pointerId, at: performance.now(), far: 0 }
    body.goal = null
    body.vx = body.vy = body.vr = 0
    body.el.style.zIndex = String((top += 1))
    board.setPointerCapture(e.pointerId)
    board.dataset.held = 'true'
    sound('peel')
    wake()
  }
  let px = 0
  let py = 0
  const move = (e: PointerEvent) => {
    const dx = e.clientX - px
    const dy = e.clientY - py
    px = e.clientX
    py = e.clientY
    if (!held || held.id !== e.pointerId) return
    const now = performance.now()
    const gap = Math.max(8, now - held.at) / 1000
    held.at = now
    held.far += Math.hypot(dx, dy)
    const b = held.body
    const edge = range(b)
    b.x = clamp(b.x + dx, edge.left - 30, edge.right + 30)
    b.y = clamp(b.y + dy, edge.up - 30, edge.down + 30)
    b.vx = b.vx * 0.5 + clamp(dx / gap, -3200, 3200) * 0.5
    b.vy = b.vy * 0.5 + clamp(dy / gap, -3200, 3200) * 0.5
  }
  const up = (e: PointerEvent) => {
    if (!held || held.id !== e.pointerId) return
    const b = held.body
    if (still || performance.now() - held.at > 90) b.vx = b.vy = 0
    b.vr = clamp(b.vx * 0.12, -260, 260)
    // Enough to be nudged back inside if it was left hanging over the edge.
    const edge = range(b)
    b.vx ||= b.x < edge.left || b.x > edge.right ? 5 : 0
    b.vy ||= b.y < edge.up || b.y > edge.down ? 5 : 0
    // A tap that goes nowhere slides a box open or shut.
    const tapped = held.far < 6 && b.el.dataset.open !== undefined
    if (tapped) b.el.dataset.open = String(b.el.dataset.open === 'false')
    held = null
    board.dataset.held = 'false'
    sound(tapped ? 'box' : 'pop')
    wake()
  }
  const first = (e: PointerEvent) => {
    px = e.clientX
    py = e.clientY
  }
  board.addEventListener('pointerdown', first, true)
  board.addEventListener('pointerdown', down)
  board.addEventListener('pointermove', move)
  board.addEventListener('pointerup', up)
  board.addEventListener('pointercancel', up)

  const send = (where: (b: Body) => { x: number; y: number; r: number }) => {
    for (const b of bodies) {
      const goal = where(b)
      if (still) {
        Object.assign(b, goal, { goal: null, vx: 0, vy: 0, vr: 0 })
        paint(b)
      } else b.goal = { ...goal, k: 90 + Math.random() * 70, c: 13 + Math.random() * 5 }
    }
    wake()
  }

  return {
    shake: () =>
      send((b) => {
        const edge = range(b)
        return {
          x: edge.left + Math.random() * (edge.right - edge.left),
          y: edge.up + Math.random() * (edge.down - edge.up),
          r: (Math.random() - 0.5) * 70,
        }
      }),
    tidy: () => send((b) => ({ x: 0, y: 0, r: b.tilt })),
    dispose: () => {
      cancelAnimationFrame(frame)
      board.removeEventListener('pointerdown', first, true)
      board.removeEventListener('pointerdown', down)
      board.removeEventListener('pointermove', move)
      board.removeEventListener('pointerup', up)
      board.removeEventListener('pointercancel', up)
    },
  }
}
