import type { Group, Object3D } from 'three'
import type { SoundName } from '@/lib/sound'
import type { Tone } from '../set'
import type { Stage } from '../stage'

/** One project as an object on the stage, with a small set built around it. */
export interface Toy {
  object: Object3D
  /** What stands around it. Each child grows out of the floor in turn. */
  set?: Group
  /** Resting height and angle of the camera. */
  rest: [number, number]
  /** What that sounds like, if anything. */
  sound?: SoundName
  /** What it does when you tap it. */
  tap: () => void
  /**
   * Returns true while something is still moving. `life` is 0 to 1: how much
   * the set should be going about its business in the background.
   */
  tick: (dt: number, life: number) => boolean
}

export type BuildToy = (stage: Stage, tone: Tone) => Toy | Promise<Toy>
