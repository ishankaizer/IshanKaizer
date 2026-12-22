import { CylinderGeometry, Group, Mesh, TorusGeometry } from 'three'
import { box, display, mesh, panel, plastic, slab } from '../make'
import { Spring } from '@/lib/spring'
import type { BuildToy } from './types'

/** Tap to turn the dial and wake the rings behind it. */
export const soulAi: BuildToy = (stage) => {
  const object = new Group()
  const white = plastic(0xf0f0f1, { roughness: 0.38 })
  const device = new Group()
  device.add(slab(0.98, 2.44, 0.26, 0.2, white, 0.045))
  device.add(panel(0.76, 1.51, 0.1, display(stage.texture('/3d/soul-ai-screen.webp')), 0, 0.36, 0.132))
  device.add(box(0.03, 0.3, 0.09, 0.012, plastic(0xc9c9cd), 0.49, 0.5, 0))

  const dial = new Group()
  dial.position.set(0, -0.78, 0.125)
  const disc = new CylinderGeometry(0.375, 0.375, 0.05, 72)
  disc.rotateX(Math.PI / 2)
  dial.add(mesh(disc, plastic(0xa9a9ad, { roughness: 0.55 })))
  const knob = new CylinderGeometry(0.105, 0.105, 0.03, 40)
  knob.rotateX(Math.PI / 2)
  dial.add(mesh(knob, white, 0, 0.21, 0.03))
  device.add(dial)
  object.add(device)

  // The interlocking rings from the project's key art.
  const rings = new Group()
  rings.position.set(0, 0.72, -1)
  const chrome = plastic(0x4f7dff, {
    metalness: 1,
    roughness: 0.16,
    clearcoat: 1,
    iridescence: 0.45,
    iridescenceIOR: 1.9,
    envMapIntensity: 2.1,
  })
  const tilts = [[1.25, 0.25, 0], [0.7, 0.9, 0.4], [1.5, -0.7, 0.9], [0.35, -0.35, 0.2], [1.0, 1.5, -0.6]]
  const hoops: Mesh[] = tilts.map(([x, y, z], i) => {
    const m = mesh(new TorusGeometry(0.98 - i * 0.08, 0.062, 18, 96), chrome)
    m.rotation.set(x, y, z)
    m.scale.z = 1.9
    rings.add(m)
    return m
  })
  object.add(rings)
  object.position.y = -0.08

  const turn = new Spring(0, 46, 9)
  let speed = 0
  let angle = 0
  return {
    object,
    rest: [0.06, -0.42],
    tap() {
      turn.target -= Math.PI / 2
      if (stage.still) turn.set(turn.target)
      else speed = 3.4
    },
    tick(dt) {
      const a = turn.step(dt)
      speed *= Math.exp(-0.9 * dt)
      if (speed < 0.03) speed = 0
      angle += speed * dt
      dial.rotation.z = turn.value
      hoops.forEach((h, i) => {
        h.rotation.x = tilts[i][0] + angle * (0.35 + i * 0.13) * (i % 2 ? -1 : 1)
        h.rotation.y = tilts[i][1] + angle * (0.5 - i * 0.07)
      })
      return a || speed > 0
    },
  }
}
