import { Group, type Mesh, MeshPhysicalMaterial } from 'three'
import { box, cutout, mesh, plastic } from '../make'
import { PlaneGeometry } from 'three'
import { Spring } from '@/lib/spring'
import type { BuildToy } from './types'

const S = 1.62
const PRIZES = ['tiger-small', 'pink-cat', 'gorilla-yellow', 'nugget', 'alien', 'gorilla-red', 'shark']

/** A blind box. Tap to open it; you do not get to choose what is inside. */
export const palkiaBox: BuildToy = async (stage) => {
  const object = new Group()
  const crate = new Group()
  object.add(crate)
  const print = (name: string) =>
    new MeshPhysicalMaterial({ map: stage.texture(`/3d/box-${name}.webp`), roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.5 })
  const card = plastic(0xb9a88f, { roughness: 0.9, clearcoat: 0 })
  const front = print('front')
  const side = print('side')
  const face = new PlaneGeometry(S, S)
  const h = S / 2
  for (const [mat, ry] of [[front, 0], [side, Math.PI / 2], [front, Math.PI], [side, -Math.PI / 2]] as const) {
    const wall = new Group()
    wall.rotation.y = ry
    wall.add(mesh(face, mat, 0, 0, h), box(S - 0.004, S - 0.004, 0.02, 0.004, card, 0, 0, h - 0.0125))
    crate.add(wall)
  }
  crate.add(box(S - 0.02, 0.02, S - 0.02, 0.005, card, 0, -h + 0.012, 0))

  const lid = new Group()
  lid.position.set(0, h, -h)
  const top = mesh(face, print('top'), 0, 0.013, h)
  top.rotation.x = -Math.PI / 2
  lid.add(top, box(S - 0.004, 0.022, S - 0.004, 0.004, card, 0, 0, h))
  crate.add(lid)
  object.position.y = -0.3
  object.scale.setScalar(0.9)

  const prizes: (Mesh | undefined)[] = []
  const load = async (i: number) => {
    if (prizes[i]) return prizes[i]
    const m = await cutout(stage, `/likes/stickers/${PRIZES[i]}.webp`, 1.02, { depth: 0.16, border: 0.035 })
    m.visible = false
    crate.add(m)
    prizes[i] = m
    return m
  }
  let next = Math.floor(Math.random() * PRIZES.length)
  await load(next)
  let shown: Mesh | undefined

  const hinge = new Spring(0, 90, 11)
  const rise = new Spring(0, 74, 9)
  const squash = new Spring(0, 220, 11)
  const pose = () => {
    lid.rotation.x = -hinge.value * 2.05
    crate.scale.set(1 - squash.value * 0.5, 1 + squash.value, 1 - squash.value * 0.5)
    if (shown) {
      shown.position.set(0, -0.28 + rise.value * 1.34, 0)
      shown.rotation.set(0, (1 - rise.value) * 2.4, Math.sin(rise.value * 3) * 0.06)
      shown.visible = rise.value > 0.03
    }
  }
  pose()

  return {
    object,
    rest: [0.34, 0.5],
    tap() {
      const open = hinge.target < 0.5
      squash.velocity = stage.still ? 0 : -1.7
      hinge.target = rise.target = open ? 1 : 0
      if (open) {
        if (shown) shown.visible = false
        shown = prizes[next]
        next = (next + 1 + Math.floor(Math.random() * (PRIZES.length - 1))) % PRIZES.length
        void load(next)
      }
    },
    tick(dt) {
      const moving = [hinge.step(dt), rise.step(dt), squash.step(dt)].some(Boolean)
      pose()
      return moving
    },
  }
}
