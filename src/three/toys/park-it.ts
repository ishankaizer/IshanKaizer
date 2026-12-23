import { CatmullRomCurve3, CylinderGeometry, ExtrudeGeometry, Group, type MeshPhysicalMaterial, Shape, Vector3 } from 'three'
import { box, fuse, mesh, plastic, seeded } from '../make'
import { ball, block, decal, drum, FLOOR, stand, type Tone } from '../set'
import { Spring, clamp, lerp, ramp } from '@/lib/spring'
import { PHONE, phone } from './phone'
import type { BuildToy } from './types'

const LIME = 0xb5f25a
/** Pin tips on the map screen, in fractions of its width and height. */
const PINS = [[0.255, 0.215], [0.33, 0.38], [0.645, 0.475], [0.12, 0.672], [0.327, 0.688]]
/** The route drawn on the navigation screen. */
const ROUTE = [[0.13, 0.505], [0.22, 0.485], [0.34, 0.455], [0.47, 0.425], [0.6, 0.392]]

const onScreen = ([u, v]: number[], z: number) =>
  new Vector3((u - 0.5) * PHONE.screenW, (0.5 - v) * PHONE.screenH, PHONE.d / 2 + z)

/** A flat map marker standing just proud of the glass, tip at the origin. */
function pin() {
  const g = new Group()
  const drop = new Shape()
  const r = 0.066
  drop.moveTo(0, 0)
  drop.bezierCurveTo(-0.018, 0.05, -r, 0.075, -r, 0.125)
  drop.absarc(0, 0.125, r, Math.PI, 0, true)
  drop.bezierCurveTo(r, 0.075, 0.018, 0.05, 0, 0)
  const body = new ExtrudeGeometry(drop, { depth: 0.022, bevelSize: 0.007, bevelThickness: 0.008, bevelSegments: 3, curveSegments: 20 })
  g.add(mesh(body, plastic(LIME, { roughness: 0.3 }), 0, 0, 0.05))
  const dot = new CylinderGeometry(0.026, 0.026, 0.012, 24)
  dot.rotateX(Math.PI / 2)
  g.add(mesh(dot, plastic(0x16161a), 0, 0.125, 0.083))
  return g
}

function car(color = 0x8fd03a) {
  const g = new Group()
  const paint = plastic(color, { roughness: 0.25, clearcoat: 1 })
  const dark = plastic(0x131417, { roughness: 0.2, clearcoat: 1 })
  // Drives along +x with its roof facing out of the screen.
  g.add(box(0.27, 0.13, 0.05, 0.022, paint, 0, 0, 0.045))
  g.add(box(0.16, 0.115, 0.05, 0.022, dark, -0.015, 0, 0.085))
  g.add(box(0.115, 0.108, 0.02, 0.01, paint, -0.015, 0, 0.109))
  const wheel = new CylinderGeometry(0.03, 0.03, 0.022, 18)
  for (const x of [-0.085, 0.085]) for (const y of [-0.062, 0.062]) g.add(mesh(wheel, dark, x, y, 0.03))
  return fuse(g)
}

const BAY = 0.46
/** Which bay is yours. The rest are taken. */
const FREE = 4
const bayX = (i: number) => -1.62 + i * BAY

/** The few streets around you: blocks, one road, a row of bays with one free. */
function city(tone: Tone) {
  const set = new Group()
  const rnd = seeded(19)
  const road = tone(-0.16)
  const line = tone(0.55)
  const ground = stand(0, 0, 0, decal(6.4, 0.62, road, 0, 0.92), decal(0.56, 3.6, road, 1.62, -1.1, 0.002))
  for (let x = -3; x < 3; x += 0.42) ground.add(decal(0.2, 0.025, line, x, 0.92, 0.006))
  for (let i = 0; i <= 8; i++) ground.add(decal(0.022, 0.5, line, bayX(i) - BAY / 2, 1.52, 0.006))
  ground.add(decal(BAY - 0.04, 0.48, tone(0.35), bayX(FREE), 1.52, 0.004))
  set.add(fuse(ground))

  const block1 = (x: number, z: number, w: number, d: number, h: number) => {
    const g = stand(x, z, 0, block(w, h, d, tone(rnd() * 0.24 - 0.06), 0.035))
    const top = tone(-0.1)
    if (rnd() > 0.35) g.add(box(w * 0.36, 0.09, d * 0.3, 0.015, top, (rnd() - 0.5) * w * 0.4, h + 0.04, (rnd() - 0.5) * d * 0.4))
    if (rnd() > 0.6) g.add(drum(0.05, 0.16, top, h))
    set.add(fuse(g))
  }
  for (const z of [-0.98, -1.78, -2.5])
    for (let x = -2.45; x < 2.9; x += 0.78) {
      if (Math.abs(x - 1.62) < 0.42) continue
      block1(x + (rnd() - 0.5) * 0.08, z, 0.6, 0.58, 0.35 + rnd() * (z < -1.5 ? 1.75 : 0.95))
    }
  block1(-1.52, 0.18, 0.86, 0.6, 0.42)
  block1(-2.42, 0.1, 0.6, 0.7, 0.8)
  block1(2.32, 0.12, 0.62, 0.66, 0.62)
  for (const [x, z, r] of [[-0.94, 0.42, 0.13], [1.12, 0.36, 0.15], [1.1, -0.2, 0.12], [2.12, 0.62, 0.1], [-2.0, 0.6, 0.11]])
    set.add(fuse(stand(x, z, 0, drum(0.016, 0.2, tone(-0.45)), ball(r, tone(-0.24), 0, 0.2 + r * 0.8))))

  // Laid flat, the toy car from the screen is a parked one.
  const colors = [0xf4f5ee, 0x23262b, 0xb8bcae, 0xf4f5ee, 0, 0x3a3f36, 0xf4f5ee, 0x8d9484]
  colors.forEach((color, i) => {
    if (i === FREE) return
    const c = car(color)
    c.rotation.set(-Math.PI / 2, 0, i % 3 ? Math.PI / 2 : -Math.PI / 2)
    c.scale.setScalar(1.36)
    set.add(stand(bayX(i), 1.52, 0, c))
  })
  return set
}

/** Tap through the booking: find a spot, drive there, reserved. */
export const parkIt: BuildToy = (stage, tone) => {
  const screens = ['map', 'route', 'booked'].map((n) => stage.texture(`/3d/park-it-${n}.webp`))
  const { group, face } = phone(screens[0], LIME)
  const object = new Group()
  group.rotation.set(-0.3, 0, 0)
  group.scale.setScalar(1.16)
  group.position.set(0.1, FLOOR + 1.2, -0.12)
  object.add(group)

  const pins = PINS.map((p, i) => {
    const o = pin()
    o.position.copy(onScreen(p, 0))
    group.add(o)
    return { o, s: new Spring(1, 170 - i * 14, 13) }
  })
  const path = new CatmullRomCurve3(ROUTE.map((p) => onScreen(p, 0)), false, 'catmullrom', 0.2)
  const ride = car()
  const goal = pin()
  goal.position.copy(onScreen([0.65, 0.475], 0))
  group.add(ride, goal)
  const set = city(tone)
  const mine = new Group()
  const body = car(0xff5a36)
  body.rotation.set(-Math.PI / 2, 0, 0)
  body.scale.setScalar(1.36)
  mine.add(body)
  const marker = pin()
  marker.scale.setScalar(2.6)
  const flag = stand(bayX(FREE), 1.5, 0, marker)
  const traffic = [0xf4f5ee, 0x23262b].map((color, i) => {
    const c = car(color)
    c.rotation.set(-Math.PI / 2, 0, i ? Math.PI : 0)
    c.scale.setScalar(1.36)
    const g = stand(0, i ? 0.79 : 1.05, 0, c)
    object.add(g)
    return { g, x: i ? 1.4 : -2.2, way: i ? -1 : 1 }
  })
  mine.position.y = FLOOR
  object.add(mine, flag)
  const planted = new Spring(0, 170, 11)
  const shown = new Spring(0, 150, 15)
  let step = 0
  let along = 0

  const pose = () => {
    pins.forEach(({ o, s }) => {
      o.scale.setScalar(Math.max(0.001, s.value))
      o.visible = s.value > 0.02
    })
    const eased = along * along * (3 - 2 * along)
    ride.position.copy(path.getPointAt(eased))
    const t = path.getTangentAt(clamp(eased, 0.001, 0.999))
    ride.rotation.z = Math.atan2(t.y, t.x)
    const k = Math.max(0.001, shown.value)
    ride.scale.setScalar(k * 1.05)
    goal.scale.setScalar(k)
    ride.visible = goal.visible = shown.value > 0.02

    // Outside, the same trip for real: along the road, then nose first into the bay.
    const turn = ramp(along, 0.62, 0.9)
    const x = lerp(-3, bayX(FREE), ramp(along, -0.25, 0.86))
    mine.position.set(x, FLOOR, lerp(1.05, 1.5, ramp(along, 0.66, 1)))
    mine.rotation.y = -turn * (Math.PI / 2)
    mine.scale.setScalar(Math.max(0.001, step ? ramp(along, 0, 0.12) : shown.value))
    mine.visible = step > 0 || shown.value > 0.02
    flag.scale.setScalar(Math.max(0.001, planted.value))
    flag.position.y = FLOOR + 0.34 + (1 - Math.min(1, planted.value)) * 0.5
    flag.visible = planted.value > 0.02
    for (const { g, x: at } of traffic) {
      g.position.x = at
      g.scale.setScalar(Math.max(0.001, ramp(3.1 - Math.abs(at), 0, 0.5) * (step === 1 ? 1 - ramp(along, 0, 0.15) : 1)))
    }
  }
  pose()

  return {
    object,
    set,
    sound: 'pop',
    rest: [0.36, -0.42],
    tap() {
      step = (step + 1) % 3
      ;(face.material as MeshPhysicalMaterial).emissiveMap = screens[step]
      pins.forEach(({ s }) => (s.target = step === 0 ? 1 : 0))
      shown.target = step === 1 ? 1 : 0
      if (step === 1) along = 0
      if (step === 2) along = 1
      planted.target = step === 2 ? 1 : 0
    },
    tick(dt, life) {
      let moving = shown.step(dt)
      if (planted.step(dt)) moving = true
      for (const t of traffic) {
        t.x += t.way * dt * life * 0.85
        if (Math.abs(t.x) > 3.1) t.x = -3.1 * t.way
      }
      for (const p of pins) if (p.s.step(dt)) moving = true
      if (step === 1 && along < 1) {
        along = stage.still ? 1 : Math.min(1, along + dt / 2.8)
        moving = true
      }
      pose()
      return moving
    },
  }
}
