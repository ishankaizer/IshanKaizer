import { AfterEffectsToy } from './after-effects'
import { BlenderToy } from './blender'
import { ChatToy } from './chatgpt'
import { ClaudeCodeToy } from './claude-code'
import { CorelToy } from './corel'
import { FigmaToy } from './figma'
import { FusionToy } from './fusion'
import { IllustratorToy } from './illustrator'
import { PhotoshopToy } from './photoshop'
import { PremiereToy } from './premiere'
import { PythonToy } from './python'

const toys: Record<string, () => React.JSX.Element> = {
  Figma: FigmaToy,
  Photoshop: PhotoshopToy,
  Blender: BlenderToy,
  'Fusion 360': FusionToy,
  Illustrator: IllustratorToy,
  'After Effects': AfterEffectsToy,
  Premiere: PremiereToy,
  Python: PythonToy,
  CorelDRAW: CorelToy,
  'Claude Code': ClaudeCodeToy,
  ChatGPT: ChatToy,
}

/** What is inside a folder: a tiny working piece of the program it is named after. */
export default function Toy({ tool }: { tool: string }) {
  const Inside = toys[tool]
  return Inside ? <Inside /> : null
}
