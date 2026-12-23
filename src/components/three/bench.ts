import { idle } from '@/lib/idle'
import type { Box } from '@/three/stage'
import type { WorkStage } from '@/three/work-stage'

/**
 * The project objects live on one canvas for the whole visit. It moves from
 * the homepage to a project page and back instead of being rebuilt, so the
 * object you were holding is still there when the page around it changes.
 */
interface Bench {
  canvas: HTMLCanvasElement
  stage?: WorkStage
}

let bench: Bench | undefined
let carried: { from: Box; at: number } | undefined
let lastShown: string | undefined

export function getBench(): Bench {
  if (!bench) {
    const canvas = document.createElement('canvas')
    canvas.className = 'stage-canvas'
    canvas.dataset.cursor = 'grow'
    canvas.setAttribute('role', 'img')
    bench = { canvas }
  }
  return bench
}

/** Drops a bench whose GPU context has gone, so the next page can try again. */
export function dropBench() {
  bench?.canvas.remove()
  bench?.stage?.dispose()
  bench = undefined
}

export const benchIsUp = () => Boolean(bench?.stage && bench.canvas.isConnected)

/** Notes where the object is on screen, just before the page changes under it. */
export function carryBench() {
  if (bench?.stage) carried = { from: bench.stage.where(), at: performance.now() }
}

export function takeCarried(): Box | undefined {
  const c = carried
  carried = undefined
  return c && performance.now() - c.at < 3000 ? c.from : undefined
}

export const rememberProject = (slug: string) => void (lastShown = slug)
export const lastProject = () => lastShown

/** Scenes are built one at a time, in quiet moments, so they never pile up. */
let queue: Promise<unknown> = Promise.resolve()
export function enqueue<T>(job: () => Promise<T> | undefined): Promise<T | undefined> {
  const run = queue.then(idle).then(job)
  queue = run.catch(() => {})
  return run
}
