import { CatmullRomCurve3, CylinderGeometry, ExtrudeGeometry, Group, type MeshPhysicalMaterial, Shape, Vector3 } from 'three'
import { box, mesh, plastic } from '../make'
import { Spring, clamp } from '@/lib/spring'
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

function car() {
  const g = new Group()
  const paint = plastic(0x8fd03a, { roughness: 0.25, clearcoat: 1 })
  const dark = plastic(0x131417, { roughness: 0.2, clearcoat: 1 })
  // Drives along +x with its roof facing out of the screen.
  g.add(box(0.27, 0.13, 0.05, 0.022, paint, 0, 0, 0.045))
  g.add(box(0.16, 0.115, 0.05, 0.022, dark, -0.015, 0, 0.085))
  g.add(box(0.115, 0.108, 0.02, 0.01, paint, -0.015, 0, 0.109))
  const wheel = new CylinderGeometry(0.03, 0.03, 0.022, 18)
  for (const x of [-0.085, 0.085]) for (const y of [-0.062, 0.062]) g.add(mesh(wheel, dark, x, y, 0.03))
  return g
}

/** Tap through the booking: find a spot, drive there, reserved. */
export const parkIt: BuildToy = (stage) => {
  const screens = ['map', 'route', 'booked'].map((n) => stage.texture(`/3d/park-it-${n}.webp`))
  const { group, face } = phone(screens[0], LIME)
  const object = new Group()
  group.rotation.set(-0.5, 0, 0)
  group.scale.setScalar(1.22)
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
  }
  pose()

  return {
    object,
    rest: [0.1, -0.5],
    tap() {
      step = (step + 1) % 3
      ;(face.material as MeshPhysicalMaterial).emissiveMap = screens[step]
      pins.forEach(({ s }) => (s.target = step === 0 ? 1 : 0))
      shown.target = step === 1 ? 1 : 0
      if (step === 1) along = 0
    },
    tick(dt) {
      let moving = shown.step(dt)
      for (const p of pins) if (p.s.step(dt)) moving = true
      if (step === 1 && along < 1) {
        along = stage.still ? 1 : Math.min(1, along + dt / 2.4)
        moving = true
      }
      pose()
      return moving
    },
  }
}
