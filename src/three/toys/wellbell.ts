import { CapsuleGeometry, CylinderGeometry, DoubleSide, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, AdditiveBlending, ExtrudeGeometry, Group, Path, Shape, TorusGeometry } from 'three'
import { box, display, fuse, mesh, paint, panel, plastic, roundRect, seeded, slab } from '../make'
import { FLOOR, ball, block, drum, stand } from '../set'
import { Spring, ramp } from '@/lib/spring'
import type { BuildToy } from './types'

const PILLS = [0xeceae4, 0xe0b23c, 0xd94fb0, 0x4a8fe0, 0x7a7f8a, 0xc92f52, 0xeceae4]

/** Tap to open the lid on the seven cartridges and dispense a dose. */
export const wellbell: BuildToy = (_stage, tone) => {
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
  const doses = new Group()
  PILLS.forEach((color, i) => {
    const x = (i - 3) * slot
    if (i) object.add(box(0.018, 0.24, D - 0.5, 0.004, navy, x - slot / 2, 0.38, 0))
    const coat = plastic(color, { roughness: 0.25, clearcoat: 1 })
    const rows = 5 - (i === 4 ? 3 : 0)
    for (let r = 0; r < rows; r++)
      for (const side of [-0.075, 0.075]) doses.add(mesh(pill, coat, x + side, 0.3 + rnd() * 0.02, -0.32 + r * 0.155))
    // Day markers along the back edge; today's is lit.
    object.add(box(0.12, 0.025, 0.07, 0.012, i === 3 ? plastic(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.6 }) : navy, x, 0.545, -D / 2 + 0.155))
  })

  object.add(fuse(doses))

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
  object.scale.setScalar(0.78)
  object.position.set(-0.05, FLOOR + 0.5, 0.4)

  // A bedside table at nine in the morning.
  const set = new Group()
  const glow = new MeshStandardMaterial({ color: tone(0.4).color, emissive: 0xffd58a, emissiveIntensity: 0, roughness: 0.9, side: DoubleSide })
  const shade = mesh(new CylinderGeometry(0.34, 0.6, 0.66, 48, 1, true), glow, 0, 1.92, 0)
  set.add(stand(1.28, -0.95, 0, drum(0.36, 0.09, tone(-0.35)), drum(0.035, 1.7, tone(-0.35)), ball(0.13, tone(0.5), 0, 1.78), shade))
  const halo = paint(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, 'rgba(255,222,150,0.9)')
    g.addColorStop(1, 'rgba(255,222,150,0)')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  })
  const pool = new MeshBasicMaterial({ map: halo, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false })
  const spill = mesh(new PlaneGeometry(3.4, 3.4), pool, 1.28, FLOOR + 0.006, -0.95)
  spill.rotation.x = -Math.PI / 2
  spill.castShadow = spill.receiveShadow = false

  const dialFace = paint(256, 256, (c) => {
    c.fillStyle = '#fbfbf6'
    c.fillRect(0, 0, 256, 256)
    c.fillStyle = '#1b2547'
    for (let i = 0; i < 12; i++) {
      c.save()
      c.translate(128, 128)
      c.rotate((i / 12) * Math.PI * 2)
      c.fillRect(-4, -108, 8, i % 3 ? 14 : 28)
      c.restore()
    }
  })
  const clock = new Group()
  clock.position.set(0, 0.46, 0)
  clock.rotation.x = -0.1
  const caseShape = new CylinderGeometry(0.44, 0.44, 0.2, 56)
  caseShape.rotateX(Math.PI / 2)
  clock.add(mesh(caseShape, plastic(0x2c3a63)))
  clock.add(panel(0.76, 0.76, 0.38, new MeshStandardMaterial({ map: dialFace, roughness: 0.6 }), 0, 0, 0.102))
  const hand = (length: number, w: number, z: number) => {
    const g = new Group()
    g.add(box(w, length, 0.012, 0.005, plastic(0x1b2547), 0, length / 2 - 0.03, 0))
    g.position.z = z
    clock.add(g)
    return g
  }
  const hours = hand(0.21, 0.036, 0.118)
  const minutes = hand(0.31, 0.026, 0.134)
  clock.add(mesh(new CylinderGeometry(0.026, 0.026, 0.07, 16).rotateX(Math.PI / 2), plastic(0xd94fb0), 0, 0, 0.12))
  const feet = [-0.26, 0.26].map((x) => ball(0.07, tone(-0.35), x, 0.07, 0.02))
  set.add(stand(-1.62, -0.55, 0.5, clock, ...feet))

  const clear = plastic(0xffffff, { transparent: true, opacity: 0.26, roughness: 0.04, clearcoat: 1, side: DoubleSide, depthWrite: false })
  const glass = mesh(new CylinderGeometry(0.21, 0.17, 0.56, 40, 1, true), clear, 0, 0.29, 0)
  const water = mesh(new CylinderGeometry(0.19, 0.162, 0.34, 40), plastic(0xa9c4ff, { transparent: true, opacity: 0.5, roughness: 0.02 }), 0, 0.2, 0)
  glass.castShadow = false
  set.add(stand(1.62, 0.55, 0, drum(0.26, 0.02, tone(-0.2)), water, glass))
  const book = stand(-1.62, 0.72, 0.5, block(0.9, 0.09, 0.62, tone(-0.42), 0.015), box(0.86, 0.07, 0.6, 0.006, tone(0.7), 0.03, 0.045, 0.012))
  const second = box(0.78, 0.08, 0.54, 0.015, tone(0.28), -0.02, 0.13, 0.01)
  second.rotation.y = -0.22
  book.add(second)
  set.add(book)
  set.add(spill)

  const lamp = new Spring(0, 90, 16)
  let time = 9
  const until = new Spring(9, 26, 10)
  const hinge = new Spring(0, 60, 12)
  const drop = new Spring(0, 160, 9)
  let pulse = 0
  const pose = () => {
    lid.rotation.x = -hinge.value * 1.95
    dose.position.y = 0.2 - drop.value * 0.315
    dose.rotation.z = drop.value * 0.5
    dose.visible = drop.value > 0.05
    glow.emissiveIntensity = lamp.value * 0.95
    pool.opacity = lamp.value * 0.6
    minutes.rotation.z = -until.value * Math.PI * 2
    hours.rotation.z = (-until.value / 12) * Math.PI * 2
    ringGlow.emissiveIntensity = 0.5 + Math.sin(pulse * 9) ** 2 * ramp(pulse, 0, 0.5) * 2.2
  }
  pose()

  return {
    object,
    set,
    sound: 'bell',
    rest: [0.5, -0.36],
    tap() {
      const open = hinge.target < 0.5
      hinge.target = open ? 1 : 0
      drop.target = open ? 1 : 0
      pulse = open ? 1.75 : 0
      lamp.target = open ? 1 : 0
      if (open) until.target = time += 1
    },
    tick(dt) {
      const a = hinge.step(dt)
      const b = drop.step(dt)
      pulse = Math.max(0, pulse - dt)
      const c = lamp.step(dt)
      const d = until.step(dt)
      pose()
      return a || b || c || d || pulse > 0
    },
  }
}
