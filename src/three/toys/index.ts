import { binkli } from './binkli'
import { divien } from './divien'
import { levelstretch } from './levelstretch'
import { materia } from './materia'
import { palkiaBox } from './palkia-box'
import { parkIt } from './park-it'
import { soulAi } from './soul-ai'
import type { BuildToy } from './types'
import { wellbell } from './wellbell'

/** Keyed by project slug. A project without a toy shows its cover instead. */
export const toys: Record<string, BuildToy> = {
  'park-it': parkIt,
  wellbell,
  'soul-ai': soulAi,
  materia,
  levelstretch,
  binkli,
  divien,
  miscellaneous: palkiaBox,
}
