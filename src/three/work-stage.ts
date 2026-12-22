import { Group } from 'three'
import { Spring } from '@/lib/spring'
import { idle } from '@/lib/idle'
import { Stage } from './stage'
import { toys } from './toys'
import type { Toy } from './toys/types'

export interface WorkStage {
  show: (slug: string) => void
  tap: () => void
  turn: (yaw: number) => void
  dispose: () => void
}

const FLOOR = -1.4
const AWAY = 7.6

/** The bench in the work section: one project's object at a time. */
export async function createWorkStage(
  canvas: HTMLCanvasElement,
  first: string,
  { onLost, onTap }: { onLost: () => void; onTap?: () => void },
): Promise<WorkStage> {
  const stage = new Stage(canvas, { fov: 24, distance: AWAY, surface: 'floor', surfaceAt: FLOOR, shadow: 0.34, pitchRange: 0.6 })
  stage.onLost = onLost
  const holder = new Group()
  stage.pivot.add(holder)
  const built = new Map<string, Promise<Toy>>()
  const enter = new Spring(1, 95, 13)
  let current: Toy | undefined
  let wanted = ''
  let swapping: Toy | undefined

  const build = (slug: string) => {
    let toy = built.get(slug)
    if (!toy) {
      // Ready to draw before it is asked for, so swapping never stutters.
      toy = Promise.resolve(toys[slug](stage)).then(async (t) => {
        await stage.warm(t.object)
        return t
      })
      built.set(slug, toy)
    }
    return toy
  }

  const mount = (toy: Toy) => {
    if (current) holder.remove(current.object)
    current = toy
    holder.add(toy.object)
    stage.face(...toy.rest)
  }

  stage.handlers = {
    tick: (dt) => {
      const moving = enter.step(dt)
      // Out quickly, swap while it is small, then settle in with a turn.
      if (swapping && enter.value < 0.12) {
        mount(swapping)
        swapping = undefined
        if (!stage.still) stage.yaw.value = stage.yaw.target - 1.5
        enter.target = 1
      }
      const k = Math.max(0.001, enter.value)
      holder.scale.setScalar(k)
      const busy = current?.tick(dt) ?? false
      return moving || busy || Boolean(swapping)
    },
    tap: () => {
      current?.tap()
      onTap?.()
    },
    // Keep the whole object in frame when the canvas is narrow.
    resize: (w, h) => {
      stage.camera.position.z = AWAY * Math.max(1, 1.12 / (w / h))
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
    } else if (toy !== current || swapping) {
      swapping = toy
      enter.target = 0
    }
    stage.invalidate()
  }

  await show(first)
  await stage.ready()

  // With a mouse, names are swept over quickly: have every object waiting.
  let gone = false
  const ahead = async () => {
    for (const slug of Object.keys(toys)) {
      await idle()
      if (gone) return
      await build(slug)
    }
  }
  if (window.matchMedia('(pointer: fine)').matches) void ahead()

  return {
    show: (slug) => void show(slug),
    tap: () => {
      current?.tap()
      stage.invalidate()
    },
    turn: (yaw) => stage.nudge(0, yaw),
    dispose: () => {
      gone = true
      for (const toy of built.values()) void toy.then((t) => t !== current && holder.add(t.object))
      queueMicrotask(() => stage.dispose())
    },
  }
}
