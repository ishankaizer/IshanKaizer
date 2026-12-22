import type { Object3D } from 'three'
import type { Stage } from '../stage'

/** One project as an object on the stage. */
export interface Toy {
  object: Object3D
  /** Resting pitch and yaw. */
  rest: [number, number]
  /** What it does when you tap it. */
  tap: () => void
  /** Returns true while something is still moving. */
  tick: (dt: number) => boolean
}

export type BuildToy = (stage: Stage) => Toy | Promise<Toy>
