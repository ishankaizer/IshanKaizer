import { CapsuleGeometry, CylinderGeometry, ExtrudeGeometry, Group, Path, Shape, TorusGeometry } from 'three'
import { box, display, mesh, paint, panel, plastic, roundRect, seeded, slab } from '../make'
import { Spring, ramp } from '@/lib/spring'
import type { BuildToy } from './types'

const PILLS = [0xeceae4, 0xe0b23c, 0xd94fb0, 0x4a8fe0, 0x7a7f8a, 0xc92f52, 0xeceae4]

/** Tap to open the lid on the seven cartridges and dispense a dose. */
export const wellbell: BuildToy = () => {
  const object = new Group()
  const shell = plastic(0xe6e4de, { roughness: 0.55 })
  const navy = plastic(0x2c3a63, { roughness: 0.35 })
  const dark = plastic(0x15181d, { roughness: 0.16, clearcoat: 1 })
  const W = 2.5
  const D = 1.35

  // Solid lower body, then a rim with a well in it for the cartridges.
  object.add(box(W, 0.86, D, 0.14, shell, 0, -0.2, 0))
  const rim = roundRect(new Shape(), W - 0.1, D - 0.1, 0.12)
  rim.holes.push(roundRect(new Path(), W - 0.36, D - 0.5, 0.05))
  const collar = new ExtrudeGeometry(rim, { depth: 0.32, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 4 })
  collar.rotateX(-Math.PI / 2)
  object.add(mesh(collar, shell, 0, 0.17, 0))
  object.add(box(W - 0.34, 0.02, D - 0.48, 0.005, plastic(0x23262e), 0, 0.235, 0))

  const slot = (W - 0.36) / 7
  const rnd = seeded(5)
  const pill = new CapsuleGeometry(0.036, 0.075, 4, 12)
  pill.rotateZ(Math.PI / 2)
  PILLS.forEach((color, i) => {
    const x = (i - 3) * slot
    if (i) object.add(box(0.018, 0.24, D - 0.5, 0.004, navy, x - slot / 2, 0.38, 0))
    const coat = plastic(color, { roughness: 0.25, clearcoat: 1 })
    const rows = 5 - (i === 4 ? 3 : 0)
    for (let r = 0; r < rows; r++)
      for (const side of [-0.075, 0.075]) object.add(mesh(pill, coat, x + side, 0.3 + rnd() * 0.02, -0.32 + r * 0.155))
    // Day markers along the back edge; today's is lit.
    object.add(box(0.12, 0.025, 0.07, 0.012, i === 3 ? plastic(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.6 }) : navy, x, 0.545, -D / 2 + 0.155))
  })

  const lid = new Group()
  lid.position.set(0, 0.57, -D / 2 + 0.09)
  const cover = box(W - 0.22, 0.045, D - 0.2, 0.03, dark, 0, 0.01, (D - 0.2) / 2)
  lid.add(cover)
  // The pill-heart mark on the lid.
  for (const side of [-1, 1]) {
    const lobe = new CapsuleGeometry(0.05, 0.1, 4, 14)
    lobe.rotateX(Math.PI / 2)
    const m = mesh(lobe, plastic(side < 0 ? 0xc9d2f5 : 0x3f5bd0), side * 0.045, 0.028, (D - 0.2) / 2)
    m.scale.y = 0.2
    m.rotation.y = side * 0.7
    lid.add(m)
  }
  object.add(lid)

  // The long pill-shaped face: screen, tray, and speaker ring.
  const bar = new Group()
  bar.position.set(0.18, -0.22, D / 2 + 0.06)
  bar.add(slab(2.2, 0.62, 0.34, 0.31, shell, 0.03))
  bar.add(panel(2.12, 0.55, 0.275, dark, 0, 0, 0.172))
  bar.add(panel(2.06, 0.49, 0.245, navy, 0, 0, 0.175))
  const face = paint(1024, 372, (c) => {
    c.fillStyle = '#eef1fa'
    c.fillRect(0, 0, 1024, 372)
    c.fillStyle = '#2c3a63'
    c.font = '500 74px "Anek Latin Variable", sans-serif'
    c.fillText('Mon', 92, 214)
    c.font = '700 78px "Anek Latin Variable", sans-serif'
    c.fillText('Good morning,', 320, 178)
    c.fillText('Reuben', 320, 254)
    c.font = '400 40px "Anek Latin Variable", sans-serif'
    c.fillStyle = '#6d7898'
    c.fillText('Morning 06:30 am', 320, 88)
    c.fillText('Next dosage at 09:00 am', 320, 322)
  })
  const screen = roundRect(new Shape(), 0.01, 0.01, 0.001)
  screen.curves = []
  screen.moveTo(0.36, -0.245)
  screen.lineTo(0.28, 0.245)
  screen.lineTo(-0.785, 0.245)
  screen.absarc(-0.785, 0, 0.245, Math.PI / 2, Math.PI * 1.5, false)
  screen.lineTo(0.36, -0.245)
  const lit = new ExtrudeGeometry(screen, { depth: 0.004, bevelEnabled: false, curveSegments: 20 })
  const uv = lit.attributes.uv
  const pos = lit.attributes.position
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + 1.03) / 1.39, (pos.getY(i) + 0.245) / 0.49)
  bar.add(mesh(lit, display(face, 0.82), 0, 0, 0.177))
  bar.add(panel(0.34, 0.33, 0.07, dark, 0.53, 0, 0.178))
  const ringGlow = plastic(0x9fd4ff, { emissive: 0x63b8ff, emissiveIntensity: 0.5 })
  const ring = mesh(new TorusGeometry(0.185, 0.013, 12, 48), ringGlow, 0.835, 0, 0.19)
  const speaker = new CylinderGeometry(0.178, 0.178, 0.02, 40)
  speaker.rotateX(Math.PI / 2)
  bar.add(ring, mesh(speaker, plastic(0x3b4a78, { roughness: 0.8 }), 0.835, 0, 0.178))
  const dose = mesh(pill, plastic(0xd94fb0, { roughness: 0.25, clearcoat: 1 }), 0.53, 0.3, 0.2)
  dose.scale.setScalar(1.25)
  bar.add(dose)
  object.add(bar)
  object.scale.setScalar(0.94)
  object.position.y = -0.24

  const hinge = new Spring(0, 60, 12)
  const drop = new Spring(0, 160, 9)
  let pulse = 0
  const pose = () => {
    lid.rotation.x = -hinge.value * 1.95
    dose.position.y = 0.2 - drop.value * 0.315
    dose.rotation.z = drop.value * 0.5
    dose.visible = drop.value > 0.05
    ringGlow.emissiveIntensity = 0.5 + Math.sin(pulse * 9) ** 2 * ramp(pulse, 0, 0.5) * 2.2
  }
  pose()

  return {
    object,
    rest: [0.42, -0.42],
    tap() {
      const open = hinge.target < 0.5
      hinge.target = open ? 1 : 0
      drop.target = open ? 1 : 0
      pulse = open ? 1.75 : 0
    },
    tick(dt) {
      const a = hinge.step(dt)
      const b = drop.step(dt)
      pulse = Math.max(0, pulse - dt)
      pose()
      return a || b || pulse > 0
    },
  }
}
