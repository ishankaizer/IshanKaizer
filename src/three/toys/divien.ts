import {
  CatmullRomCurve3,
  ConeGeometry,
  CylinderGeometry,
  Group,
  IcosahedronGeometry,
  SphereGeometry,
  TubeGeometry,
  Vector3,
  type Mesh,
} from 'three'
import { mesh, plastic, seeded } from '../make'
import { FLOOR, ball, stand } from '../set'
import { ramp } from '@/lib/spring'
import type { BuildToy } from './types'

const ROCK = [0x1f5c55, 0x2f7d6b, 0x18304f, 0x86a77a, 0x245a86, 0x6f9b78, 0x1b3d55, 0x3d8f78]

function fish(color: number) {
  const g = new Group()
  const body = mesh(new SphereGeometry(0.09, 10, 8), plastic(color, { flatShading: true }))
  body.scale.set(1.45, 1, 0.62)
  const tail = new ConeGeometry(0.08, 0.12, 4)
  tail.rotateZ(-Math.PI / 2)
  g.add(body, mesh(tail, plastic(color, { flatShading: true }), -0.17, 0, 0))
  const band = mesh(new CylinderGeometry(0.086, 0.086, 0.028, 10), plastic(0xffffff), 0.025, 0, 0)
  band.rotation.z = Math.PI / 2
  band.scale.set(1.04, 1, 0.66)
  g.add(band)
  for (const z of [-0.045, 0.045]) g.add(mesh(new SphereGeometry(0.014, 8, 6), plastic(0x101014), 0.095, 0.02, z))
  return g
}

/** Tap to feed it a new idea: the coral regrows from the seabed up. */
export const divien: BuildToy = (stage, tone) => {
  const object = new Group()
  const rnd = seeded(41)
  const parts: { m: { scale: Vector3 }; at: number }[] = []
  const grow = (m: Mesh | Group, at: number) => {
    object.add(m)
    parts.push({ m, at })
  }

  const sand = new CylinderGeometry(1.02, 0.82, 0.2, 11, 1)
  object.add(mesh(sand, plastic(0x2f86a6, { flatShading: true, roughness: 0.8 }), 0, -1.12, 0))

  // The tower: leaning, faceted boulders, each its own colour.
  let x = 0
  let z = 0
  for (let i = 0; i < 9; i++) {
    const r = 0.5 - i * 0.034
    const g = new IcosahedronGeometry(r, 0)
    g.scale(1, 0.56, 0.92)
    const m = mesh(g, plastic(ROCK[i % ROCK.length], { flatShading: true, roughness: 0.6 }), x, -0.86 + i * 0.215, z)
    m.rotation.set((rnd() - 0.5) * 0.4, rnd() * 6, (rnd() - 0.5) * 0.45)
    grow(m, i * 0.075)
    x += (rnd() - 0.5) * 0.15
    z += (rnd() - 0.5) * 0.12
  }

  // Branches: where the brief splits into ideas.
  const limb = plastic(0xa9c3c4, { roughness: 0.5 })
  const top = new Vector3(x, 0.92, z)
  const tips = [[-0.86, 1.28, 0.1], [0.78, 1.38, 0.15], [0.02, 1.52, -0.12], [-0.42, 1.02, 0.55], [0.5, 1.0, -0.5]]
  tips.forEach(([tx, ty, tz], i) => {
    const end = new Vector3(tx, ty, tz)
    const middle = top.clone().lerp(end, 0.5).add(new Vector3(0, -0.1, 0))
    const g = new Group()
    g.position.copy(top)
    const local = [new Vector3(), middle.sub(top), end.clone().sub(top)]
    g.add(mesh(new TubeGeometry(new CatmullRomCurve3(local), 16, 0.042, 8), limb))
    g.add(mesh(new SphereGeometry(0.105, 18, 14), plastic(0xd6e4e2, { roughness: 0.3 }), local[2].x, local[2].y, local[2].z))
    grow(g, 0.72 + i * 0.05)
  })

  // Seabed growth.
  const colors = [0xf0569e, 0xf6a233, 0xb9d13c, 0x9a5be0, 0xf0569e, 0xe5533c]
  colors.forEach((color, i) => {
    const a = (i / colors.length) * Math.PI * 2 + 0.35
    const g = new Group()
    g.position.set(Math.cos(a) * 0.76, -1.03, Math.sin(a) * 0.7)
    const coat = plastic(color, { flatShading: true })
    for (let k = 0; k < 5; k++) {
      const h = 0.2 + rnd() * 0.3
      const c = new CylinderGeometry(0.022, 0.048, h, 6)
      c.translate(0, h / 2, 0)
      const m = mesh(c, coat)
      m.rotation.set((rnd() - 0.5) * 1.1, 0, (rnd() - 0.5) * 1.1)
      g.add(m)
    }
    grow(g, 0.1 + i * 0.06)
  })

  const school = [0xff9a2e, 0xffb02e, 0xff8a1e, 0xf7c948, 0xff9a2e].map((color, i) => {
    const f = fish(color)
    object.add(f)
    return { f, r: 0.92 + (i % 3) * 0.12, y: 0.5 - i * 0.24, a: i * 1.3, v: 0.5 + (i % 2) * 0.16 }
  })
  object.scale.setScalar(0.94)
  object.position.y = FLOOR + 1.13

  // The rest of the seabed, in the water's own blue.
  const set = new Group()
  for (const [px, pz, r, k] of [[-1.7, -0.9, 0.62, -0.12], [-2.25, -0.3, 0.4, 0.06], [1.75, -1.2, 0.8, -0.16], [2.35, -0.35, 0.42, 0.08], [1.5, 0.95, 0.24, 0.12], [-1.35, 1.0, 0.2, 0.1], [0.3, -2.1, 0.95, -0.2]]) {
    const g = new IcosahedronGeometry(r, 0)
    g.scale(1.15, 0.72, 1)
    const rock = tone(k).clone()
    rock.flatShading = true
    set.add(stand(px, pz, px * 3, mesh(g, rock, 0, r * 0.45, 0)))
  }
  const weed = [[-2.0, -1.6, 9], [-1.45, -1.75, 7], [2.2, -1.9, 10], [1.25, -1.9, 7], [-1.95, 0.55, 5], [2.0, 0.45, 5]].map(([px, pz, n], i) => {
    const leaves: Mesh[] = []
    const stem = stand(px, pz, i)
    const stalk = new CylinderGeometry(0.012, 0.026, n * 0.17 + 0.1, 8)
    stem.add(mesh(stalk, tone(0.1), 0, (n * 0.17 + 0.1) / 2, 0))
    for (let k = 0; k < n; k++) {
      const side = k % 2 ? 1 : -1
      const blade = new SphereGeometry(0.2 - k * 0.009, 14, 10)
      blade.scale(1, 0.36, 0.14)
      blade.translate(0.15, 0, 0)
      const leaf = mesh(blade, tone(i % 2 ? 0.14 : 0.26), 0, 0.12 + k * 0.17, 0)
      leaf.rotation.z = side > 0 ? 0.7 : Math.PI - 0.7
      stem.add(leaf)
      leaves.push(leaf)
    }
    set.add(stem)
    return leaves
  })
  const air = plastic(0xffffff, { transparent: true, opacity: 0.5, roughness: 0.05, clearcoat: 1 })
  const bubbles = Array.from({ length: 14 }, (_, i) => {
    const b = ball(0.03 + rnd() * 0.05, air)
    b.castShadow = false
    object.add(b)
    return { b, x: (rnd() - 0.5) * 2.6, z: (rnd() - 0.5) * 1.8, at: i / 14, v: 0.16 + rnd() * 0.12 }
  })

  let growth = 1.4
  let swim = 0
  const pose = () => {
    for (const { m, at } of parts) {
      const t = ramp(growth, at, at + 0.3)
      m.scale.setScalar(Math.max(0.001, t + Math.sin(t * Math.PI) * 0.12))
    }
    for (const { f, r, y, a, v } of school) {
      const angle = a + swim * v
      f.position.set(Math.cos(angle) * r, y + Math.sin(swim * 1.3 + a) * 0.05, Math.sin(angle) * r)
      f.rotation.y = -angle - Math.PI / 2
    }
  }
  const flow = () => {
    weed.forEach((leaves, w) =>
      leaves.forEach((leaf, k) => {
        leaf.position.x = Math.sin(swim * 1.6 + w + k * 0.5) * 0.008 * k
        leaf.rotation.x = Math.sin(swim * 1.3 + k * 0.6 + w) * 0.25
      }),
    )
    for (const { b, x: bx, z: bz, at, v } of bubbles) {
      const t = (at + swim * v) % 1
      b.position.set(bx + Math.sin(swim * 2 + at * 20) * 0.05, -1.1 + t * 2.9, bz)
      b.scale.setScalar(Math.max(0.001, ramp(t, 0, 0.1) * (1 - ramp(t, 0.88, 1))))
    }
  }
  pose()
  flow()

  let energy = 0
  return {
    object,
    set,
    sound: 'bubbles',
    rest: [0.24, -0.3],
    tap() {
      if (stage.still) return
      growth = 0
      energy = 2.6
    },
    tick(dt, life) {
      const growing = growth < 1.4
      if (growing) growth = Math.min(1.4, growth + dt * 0.95)
      energy *= Math.exp(-0.55 * dt)
      if (energy < 0.05) energy = 0
      swim += Math.max(energy, life * 0.75) * dt
      pose()
      flow()
      return growing || energy > 0
    },
  }
}
