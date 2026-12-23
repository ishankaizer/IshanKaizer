import { Group } from 'three'
import { projects } from '@/data/projects'
import { sound } from '@/lib/sound'
import { idle } from '@/lib/idle'
import { Spring, clamp } from '@/lib/spring'
import { FLOOR, raise, tones } from './set'
import { type Box, Stage } from './stage'
import { toys } from './toys'
import type { Toy } from './toys/types'

export interface WorkStage {
  show: (slug: string) => void
  tap: () => void
  /** Puts the canvas in another part of the page, sliding over from `from` if given. */
  moveTo: (focus: HTMLElement, from?: Box) => void
  where: () => Box
  dispose: () => void
}

const AWAY = 9.1
/** Seconds the set stays busy after somebody last did something. */
const BUSY = 14

/** The bench: one project's object and its set at a time. */
export async function createWorkStage(
  canvas: HTMLCanvasElement,
  focus: HTMLElement,
  first: string,
  { onLost }: { onLost: () => void },
): Promise<WorkStage> {
  const stage = new Stage(canvas, {
    fov: 24,
    distance: AWAY,
    surface: 'floor',
    surfaceAt: FLOOR,
    shadow: 0.3,
    pitchRange: 0.45,
    orbit: true,
    aimAt: -0.5,
    reach: 4.6,
    lean: 0.05,
  })
  stage.onLost = onLost
  stage.moved(focus)
  const holder = new Group()
  stage.pivot.add(holder)
  const built = new Map<string, Promise<Toy>>()
  const enter = new Spring(1, 95, 13)
  let grown = 1
  let awake = BUSY
  let current: Toy | undefined
  let wanted = ''
  let swapping: Toy | undefined

  const build = (slug: string) => {
    let toy = built.get(slug)
    if (!toy) {
      const ground = projects.find((p) => p.slug === slug)?.toy?.ground ?? '#dddddd'
      // Ready to draw before it is asked for, so swapping never stutters.
      toy = Promise.resolve(toys[slug](stage, tones(ground))).then(async (t) => {
        await stage.warm(t.object)
        if (t.set) await stage.warm(t.set)
        return t
      })
      built.set(slug, toy)
    }
    return toy
  }

  const mount = (toy: Toy) => {
    holder.clear()
    current = toy
    holder.add(toy.object)
    if (toy.set) holder.add(toy.set)
    toy.tick(0, 0)
    stage.face(...toy.rest)
  }
  const wake = () => {
    awake = BUSY
    stage.invalidate()
  }

  // With a mouse, names are swept over quickly, so once the section is on
  // screen, get every object ready.
  let gone = false
  let started = false
  const ahead = async () => {
    for (const slug of Object.keys(toys)) {
      await idle()
      if (gone) return
      await build(slug)
    }
  }

  const press = () => {
    if (current?.sound) sound(current.sound)
    current?.tap()
    wake()
  }

  stage.handlers = {
    tick: (dt) => {
      const moving = enter.step(dt)
      // Out quickly, swap while it is small, then settle in with a turn.
      if (swapping && enter.value < 0.12) {
        mount(swapping)
        swapping = undefined
        grown = 0
        if (!stage.still) stage.yaw.value = stage.yaw.target - 1.1
        enter.target = 1
      }
      const k = Math.max(0.001, enter.value)
      if (current) {
        current.object.userData.scale ??= current.object.scale.x
        current.object.scale.setScalar(current.object.userData.scale * k)
        current.object.userData.y ??= current.object.position.y
        // Shrinks towards the floor rather than into mid air.
        current.object.position.y = FLOOR + (current.object.userData.y - FLOOR) * k
      }
      if (!swapping && grown < 1) grown = Math.min(1, grown + dt / 1.15)
      if (current?.set && (grown < 1 || moving || swapping)) raise(current.set, swapping ? Math.min(grown, k * 0.6) : grown)
      awake = Math.max(0, awake - dt)
      const life = stage.still || stage.strained ? 0 : clamp(awake / 2, 0, 1)
      const busy = current?.tick(dt, life) ?? false
      return moving || busy || life > 0 || grown < 1 || Boolean(swapping)
    },
    tap: () => press(),
    seen: () => {
      awake = BUSY
      if (!started && window.matchMedia('(pointer: fine)').matches) {
        started = true
        void ahead()
      }
    },
    hover: () => {
      awake = BUSY
      return false
    },
    // Keep the whole object in frame when the space for it is narrow.
    resize: (w, h) => {
      stage.distance = AWAY * Math.max(1, 1.12 / (w / h))
    },
  }

  const show = async (slug: string) => {
    if (slug === wanted || !toys[slug]) return
    wanted = slug
    const toy = await build(slug)
    if (slug !== wanted) return
    if (!current || stage.still) {
      mount(toy)
      enter.set(1)
      grown = stage.still ? 1 : 0
      if (toy.set) raise(toy.set, grown)
    } else if (toy !== current || swapping) {
      swapping = toy
      enter.target = 0
    }
    wake()
  }

  await show(first)
  await stage.ready()


  return {
    show: (slug) => void show(slug),
    tap: press,
    moveTo: (next, from) => {
      stage.moved(next)
      if (from) stage.settleFrom(from)
      wake()
    },
    where: () => stage.onScreen(),
    dispose: () => {
      gone = true
      for (const toy of built.values())
        void toy.then((t) => {
          holder.add(t.object)
          if (t.set) holder.add(t.set)
        })
      queueMicrotask(() => stage.dispose())
    },
  }
}
