import {
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  type Object3D,
  Path,
  PlaneGeometry,
  Shape,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three'
import { box, mesh, paint, panel, plastic } from '../make'
import { Spring } from '@/lib/spring'
import type { BuildToy } from './types'

const R = 0.62
const HALF = 1.32

/** Tap to hit a pothole: the floor tips, the pistons work, the bed stays level. */
export const levelstretch: BuildToy = (stage) => {
  const object = new Group()
  const white = plastic(0xf4f5f7, { roughness: 0.4 })
  const blue = plastic(0x3f93e8, { roughness: 0.35 })
  const steel = plastic(0xb9bec6, { metalness: 0.7, roughness: 0.3 })
  const cradle = new Group()
  cradle.position.y = 0.2
  object.add(cradle)

  const hoop = new Shape()
  hoop.absarc(0, 0, R, 0, Math.PI * 2, false)
  const hollow = new Path()
  hollow.absarc(0, 0, R - 0.075, 0, Math.PI * 2, true)
  hoop.holes.push(hollow)
  const ring = new ExtrudeGeometry(hoop, { depth: 0.24, bevelSize: 0.012, bevelThickness: 0.012, curveSegments: 48 })
  ring.rotateY(Math.PI / 2)
  const trim = new TorusGeometry(R - 0.03, 0.026, 10, 72)
  trim.rotateY(Math.PI / 2)
  for (const x of [-HALF - 0.12, HALF - 0.12]) {
    cradle.add(mesh(ring, white, x, 0, 0), mesh(trim, blue, x - 0.012, 0, 0), mesh(trim, blue, x + 0.252, 0, 0))
  }

  // The trough: the lower part of the same cylinder, open at the top.
  const arc = Math.PI * 0.82
  const trough = new PlaneGeometry(HALF * 2, arc, 1, 40)
  const pos = trough.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const t = pos.getY(i)
    pos.setY(i, -Math.cos(t) * (R - 0.03))
    pos.setZ(i, -Math.sin(t) * (R - 0.03))
  }
  trough.computeVertexNormals()
  cradle.add(mesh(trough, plastic(0xf4f5f7, { roughness: 0.4, side: DoubleSide })))
  const rail = new CylinderGeometry(0.024, 0.024, HALF * 2, 12)
  rail.rotateZ(Math.PI / 2)
  const a = arc / 2
  for (const s of [-1, 1]) cradle.add(mesh(rail, blue, 0, -Math.cos(a) * (R - 0.03), s * Math.sin(a) * (R - 0.03)))
  for (const s of [-1, 1]) cradle.add(mesh(rail, blue, 0, Math.cos(0.42) * (R - 0.03), s * Math.sin(0.42) * (R - 0.03)))

  // Bed, mattress and pillow.
  cradle.add(box(HALF * 2 - 0.1, 0.05, 0.98, 0.02, steel, 0, -0.17, 0))
  cradle.add(box(HALF * 2 - 0.14, 0.1, 0.94, 0.045, plastic(0xffffff, { roughness: 0.85, clearcoat: 0 }), 0, -0.1, 0))
  cradle.add(box(0.36, 0.11, 0.62, 0.055, plastic(0xffffff, { roughness: 0.9, clearcoat: 0 }), HALF - 0.36, -0.01, 0))

  // Vitals panel on the front.
  const monitor = new Group()
  monitor.position.set(0, -0.16, R - 0.03)
  monitor.rotation.x = 0.06
  monitor.add(box(0.72, 0.26, 0.07, 0.05, white))
  const pulse = (c: CanvasRenderingContext2D) => {
    c.fillStyle = '#0c1216'
    c.fillRect(0, 0, 128, 96)
    c.strokeStyle = '#5ff08a'
    c.lineWidth = 4
    c.beginPath()
    for (let x = 0; x <= 128; x += 2) {
      const p = (x % 64) / 64
      const y = 50 - (p > 0.4 && p < 0.47 ? 32 : p >= 0.47 && p < 0.54 ? -18 : p > 0.62 && p < 0.74 ? 8 : 0)
      if (x) c.lineTo(x, y)
      else c.moveTo(x, y)
    }
    c.stroke()
  }
  const readout = plastic(0x000000, { emissive: 0xffffff, emissiveMap: paint(128, 96, pulse), roughness: 0.2 })
  monitor.add(panel(0.22, 0.165, 0.025, readout, -0.18, 0, 0.037))
  for (let i = 0; i < 9; i++)
    monitor.add(box(0.05, 0.03, 0.02, 0.01, plastic(0xe9d9b5), 0.06 + (i % 3) * 0.085, 0.055 - Math.floor(i / 3) * 0.055, 0.036))
  cradle.add(monitor)

  // The floor tips; four pistons span whatever gap that leaves.
  const floor = new Group()
  floor.position.y = -0.92
  floor.add(box(HALF * 2 + 0.7, 0.07, 1.3, 0.03, steel))
  object.add(floor)
  const pistons = [-1, 1].flatMap((sx) =>
    [-1, 1].map((sz) => {
      const foot = new Vector3(sx * (HALF - 0.02), 0.06, sz * 0.48)
      const head = new Vector3(sx * (HALF - 0.02), -0.36, sz * 0.48)
      const cap = mesh(new SphereGeometry(0.1, 24, 18), white, head.x, head.y, head.z)
      cap.scale.set(1, 1.5, 1)
      cradle.add(cap)
      const unit = new CylinderGeometry(1, 1, 1, 18)
      unit.translate(0, 0.5, 0)
      const sleeve = mesh(unit, white)
      const rod = mesh(unit, steel)
      const base = mesh(new SphereGeometry(0.065, 18, 14), plastic(0xe6d9b8), foot.x, foot.y, foot.z)
      floor.add(base)
      object.add(sleeve, rod)
      return { foot, head, sleeve, rod }
    }),
  )
  const up = new Vector3(0, 1, 0)
  const from = new Vector3()
  const to = new Vector3()
  const span = (part: Object3D, start: Vector3, dir: Vector3, length: number, radius: number) => {
    part.position.copy(start)
    part.quaternion.setFromUnitVectors(up, dir)
    part.scale.set(radius, length, radius)
  }
  object.scale.setScalar(0.87)

  const roll = new Spring(0, 34, 2.6)
  const tip = new Spring(0, 46, 3)
  const heave = new Spring(0, 90, 7)
  const pose = () => {
    floor.rotation.set(tip.value, 0, roll.value)
    floor.position.y = -0.92 + heave.value
    floor.updateMatrix()
    cradle.updateMatrix()
    for (const p of pistons) {
      from.copy(p.foot).applyMatrix4(floor.matrix)
      to.copy(p.head).applyMatrix4(cradle.matrix)
      const length = from.distanceTo(to)
      const dir = to.clone().sub(from).normalize()
      span(p.rod, from, dir, length, 0.034)
      span(p.sleeve, from, dir, Math.min(0.24, length * 0.6), 0.055)
    }
  }
  pose()
  let way = 1

  return {
    object,
    rest: [0.26, -0.5],
    tap() {
      way = -way
      roll.velocity = way * (stage.still ? 0 : 1.75)
      tip.velocity = -way * (stage.still ? 0 : 1.2)
      heave.velocity = stage.still ? 0 : 0.9
      if (stage.still) roll.set(roll.value ? 0 : 0.14)
    },
    tick(dt) {
      const moving = [roll.step(dt), tip.step(dt), heave.step(dt)].some(Boolean)
      pose()
      return moving
    },
  }
}
