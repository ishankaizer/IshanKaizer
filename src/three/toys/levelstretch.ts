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
import { box, fuse, mesh, paint, panel, plastic } from '../make'
import { FLOOR, block, decal, drum, stand } from '../set'
import { sound } from '@/lib/sound'
import { Spring, ramp } from '@/lib/spring'
import type { BuildToy } from './types'

const R = 0.62
const HALF = 1.32

/** Tap to hit a pothole: the floor tips, the pistons work, the bed stays level. */
export const levelstretch: BuildToy = (stage, tone) => {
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
  object.scale.setScalar(0.84)
  object.position.y = FLOOR + 1.34

  // The ambulance is down to its floor and wheels, so you can see what it does.
  const tyre = new CylinderGeometry(0.3, 0.3, 0.2, 36)
  tyre.rotateX(Math.PI / 2)
  const hub = new CylinderGeometry(0.15, 0.15, 0.21, 24)
  hub.rotateX(Math.PI / 2)
  const black = plastic(0x201820, { roughness: 0.8, clearcoat: 0 })
  const wheels = [-1, 1].flatMap((sx) =>
    [-1, 1].map((sz) => {
      const g = new Group()
      g.position.set(sx * 1.02, -1.29, sz * 0.6)
      g.add(mesh(tyre, black), mesh(hub, steel), box(0.05, 0.24, 0.22, 0.01, black))
      object.add(g)
      return { g, hop: new Spring(0, 260, 13), front: sx > 0 }
    }),
  )

  const set = new Group()
  const road = stand(0, 0, 0, decal(9, 2.5, tone(-0.1)), decal(9, 0.05, tone(0.6), 0, 1.12, 0.006), decal(9, 0.05, tone(0.6), 0, -1.12, 0.006))
  set.add(road)
  const hole = new CylinderGeometry(0.34, 0.26, 0.012, 9)
  const pothole = mesh(hole, tone(-0.62), 9, 0.006, 0.62)
  pothole.scale.z = 0.8
  road.add(pothole)
  // Things the road carries past, wrapping round from one end to the other.
  const LENGTH = 7.2
  const passing: { o: Object3D; x: number }[] = []
  const stream = new Group()
  set.add(stream)
  const pass = (o: Object3D, x: number) => {
    stream.add(fuse(o))
    passing.push({ o, x })
  }
  for (let i = 0; i < 9; i++) pass(stand(0, -1.62, 0, decal(0.44, 0.06, tone(0.6), 0, 1.62 + 0.86, 0.007)), i * 0.8)
  for (const x of [0.4, 2.8, 5.2]) {
    const cone = new CylinderGeometry(0.03, 0.15, 0.42, 24)
    const stripe = new CylinderGeometry(0.075, 0.105, 0.1, 24)
    pass(stand(0, 1.45, 0, block(0.36, 0.04, 0.36, tone(-0.35)), mesh(cone, tone(0.18), 0, 0.25, 0), mesh(stripe, tone(0.85), 0, 0.27, 0)), x)
  }
  for (const x of [1.5, 5.1]) {
    const arm = box(0.05, 0.05, 0.8, 0.02, tone(-0.3), 0, 2.5, 0.36)
    pass(stand(0, -1.6, 0, drum(0.1, 0.12, tone(-0.3)), drum(0.035, 2.5, tone(-0.3)), arm, box(0.16, 0.06, 0.34, 0.03, tone(0.7), 0, 2.47, 0.68)), x)
  }
  for (const [x, h] of [[0.2, 0.9], [1.3, 1.5], [2.5, 0.7], [3.6, 1.8], [4.7, 1.1], [6, 1.4]])
    pass(stand(0, -2.65, 0, block(0.95, h, 0.7, tone(0.12), 0.05), box(0.4, 0.1, 0.3, 0.02, tone(0), 0.1, h + 0.05, 0)), x)
  let speed = 0
  let rolled = 0

  const roll = new Spring(0, 34, 2.6)
  const tip = new Spring(0, 46, 3)
  const heave = new Spring(0, 90, 7)
  const pose = () => {
    for (const { o, x } of passing) {
      const at = ((((x - rolled) % LENGTH) + LENGTH) % LENGTH) - LENGTH / 2
      o.position.x = at
      o.scale.setScalar(Math.max(0.001, ramp(LENGTH / 2 - Math.abs(at), 0, 0.55)))
    }
    for (const { g, hop } of wheels) {
      g.position.y = -1.29 + hop.value
      g.rotation.z = -rolled / 0.26
    }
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

  /** One axle drops into the hole and climbs out again. */
  const hit = (front: boolean) => {
    const way = front ? -1 : 1
    sound('thud')
    roll.velocity += way * 1.5
    tip.velocity += 0.95
    heave.velocity += 0.5
    wheels.forEach((w) => w.front === front && (w.hop.velocity = -1.6))
  }

  return {
    object,
    set,
    rest: [0.3, -0.46],
    tap() {
      if (stage.still) return roll.set(roll.value ? 0 : 0.14)
      speed = 4.6
      pothole.position.x = 2.9
    },
    tick(dt, life) {
      speed *= Math.exp(-0.75 * dt)
      if (speed < 0.02) speed = 0
      const run = Math.max(speed, life * 0.9) * dt
      rolled += run
      const before = pothole.position.x
      pothole.position.x -= run
      pothole.visible = Math.abs(pothole.position.x) < 3.6
      for (const at of [0.86, -0.86]) if (before > at && pothole.position.x <= at) hit(at > 0)
      const moving = [...wheels.map((w) => w.hop.step(dt)), speed > 0, roll.step(dt), tip.step(dt), heave.step(dt)].some(Boolean)
      pose()
      return moving
    },
  }
}
