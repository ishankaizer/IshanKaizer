import {
  BufferAttribute,
  CapsuleGeometry,
  Group,
  IcosahedronGeometry,
  type Raycaster,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { Spring, clamp } from '@/lib/spring'
import { sound } from '@/lib/sound'
import { box, mesh, plastic, slab } from './make'
import { Stage } from './stage'

export interface Prop {
  dispose: () => void
}
export interface Switch extends Prop {
  /** Matches the rocker to the theme when something else changed it. */
  set: (on: boolean) => void
}

/** A light switch, and it is wired to the lights. */
export async function createSwitch(canvas: HTMLCanvasElement, on: boolean, onFlip: () => void, onLost: () => void): Promise<Switch> {
  const stage = new Stage(canvas, { fov: 24, distance: 7.4, surface: 'wall', surfaceAt: -0.14, shadow: 0.34, rest: [0.12, -0.36], pitchRange: 0.35 })
  stage.onLost = onLost
  const ivory = plastic(0xf3efe6, { roughness: 0.3, clearcoat: 0.6 })
  const metal = plastic(0xb9b9bd, { metalness: 0.9, roughness: 0.3 })
  const g = new Group()
  stage.pivot.add(g)
  g.add(slab(2.0, 2.4, 0.2, 0.24, ivory, 0.07))
  const well = slab(1.02, 1.5, 0.06, 0.1, plastic(0xcfc9bb, { roughness: 0.7 }), 0.02)
  well.position.z = 0.09
  g.add(well)
  for (const y of [-0.98, 0.98]) {
    const screw = mesh(new SphereGeometry(0.075, 24, 16), metal, 0, y, 0.095)
    screw.scale.z = 0.35
    const slot = box(0.11, 0.018, 0.02, 0.004, plastic(0x55555a), 0, y, 0.122)
    slot.rotation.z = y > 0 ? 0.5 : -0.9
    g.add(screw, slot)
  }
  const rocker = new Group()
  rocker.position.z = 0.1
  const top = box(0.9, 0.7, 0.24, 0.05, ivory, 0, 0.33, 0.035)
  top.rotation.x = -0.14
  const bottom = box(0.9, 0.7, 0.24, 0.05, ivory, 0, -0.33, 0.035)
  bottom.rotation.x = 0.14
  const mark = mesh(new CapsuleGeometry(0.018, 0.16, 4, 12), plastic(0x6b3853), 0, 0.42, 0.165)
  mark.rotation.x = -0.14
  const ring = mesh(new TorusGeometry(0.08, 0.018, 12, 36), plastic(0x6b3853), 0, -0.4, 0.165)
  ring.rotation.x = 0.14
  rocker.add(top, bottom, mark, ring)
  g.add(rocker)

  const tilt = new Spring(on ? 1 : -1, 620, 27)
  stage.handlers = {
    tick: (dt) => {
      const moving = tilt.step(dt)
      rocker.rotation.x = tilt.value * 0.17
      return moving
    },
    tap: () => {
      tilt.target = -tilt.target
      if (stage.still) tilt.set(tilt.target)
      sound('switch')
      onFlip()
    },
  }
  rocker.rotation.x = tilt.value * 0.17
  await stage.ready()
  return {
    set: (next) => {
      tilt.target = next ? 1 : -1
      stage.invalidate()
    },
    dispose: () => stage.dispose(),
  }
}

/** Something soft with a face. Poke it, pull it, let go. */
export async function createBlob(canvas: HTMLCanvasElement, onLost: () => void): Promise<Prop> {
  const stage = new Stage(canvas, { fov: 24, distance: 7.4, surface: 'floor', surfaceAt: -1.12, shadow: 0.34, rest: [0.16, -0.2], pitchRange: 0.4, orbit: true, aimAt: -0.12, lean: 0.12 })
  stage.onLost = onLost

  const ball = new IcosahedronGeometry(1, 24)
  ball.deleteAttribute('uv')
  ball.deleteAttribute('normal')
  const shape = mergeVertices(ball, 1e-4)
  const pos = shape.attributes.position as BufferAttribute
  const n = pos.count
  // A pear that has sat down: heavy at the bottom, flat where it touches the table.
  for (let i = 0; i < n; i++) {
    const y = pos.getY(i)
    const wide = 1.1 - y * 0.17
    pos.setXYZ(i, pos.getX(i) * wide, Math.max(-0.98, y * 1.08 + 0.04) - 0.1, pos.getZ(i) * wide)
  }
  const rest = Float32Array.from(pos.array)
  const off = new Float32Array(n * 3)
  const vel = new Float32Array(n * 3)
  shape.computeVertexNormals()
  const skin = plastic(0xd9588c, { roughness: 0.34, clearcoat: 0.7, clearcoatRoughness: 0.3, sheen: 0.6, sheenRoughness: 0.4 })
  const body = mesh(shape, skin)
  stage.pivot.add(body)

  // Each feature rides on the point of skin nearest to it.
  const ink = plastic(0x1c1319, { roughness: 0.15, clearcoat: 1 })
  const shine = plastic(0xffffff, { roughness: 0.2 })
  const nearest = (x: number, y: number) => {
    let best = 0
    let gap = Infinity
    for (let i = 0; i < n; i++) {
      if (rest[i * 3 + 2] < 0) continue
      const d = (rest[i * 3] - x) ** 2 + (rest[i * 3 + 1] - y) ** 2
      if (d < gap) {
        gap = d
        best = i
      }
    }
    return best
  }
  const eye = (x: number) => {
    const e = new Group()
    const pupil = mesh(new SphereGeometry(0.1, 24, 18), ink)
    pupil.scale.set(1, 1.3, 0.55)
    e.add(pupil, mesh(new SphereGeometry(0.032, 14, 10), shine, 0.03, 0.055, 0.045))
    body.add(e)
    return { g: e, at: nearest(x, 0.34), blink: 1 }
  }
  const eyes = [eye(-0.25), eye(0.25)]
  const mouth = mesh(new TorusGeometry(0.1, 0.024, 10, 28, Math.PI), ink)
  mouth.rotation.z = Math.PI
  const lips = new Group()
  lips.add(mouth)
  body.add(lips)
  const smile = { g: lips, at: nearest(0, 0.13) }

  const grip = new Vector3()
  const push = new Vector3()
  const pull = new Vector3()
  const start = new Vector3()
  const point = new Vector3()
  const facing = new Vector3()
  let depth = 0
  let held = false
  let poke = 0

  /** Where the pointer is, on the plane through the grabbed point that faces the camera. */
  const follow = (ray: Raycaster, out: Vector3) => {
    stage.camera.getWorldDirection(facing)
    const t = (depth - ray.ray.origin.dot(facing)) / ray.ray.direction.dot(facing)
    return body.worldToLocal(out.copy(ray.ray.origin).addScaledVector(ray.ray.direction, t))
  }

  stage.handlers = {
    grab: (ray) => {
      const hit = ray.intersectObject(body, false)[0]
      if (!hit?.face) return false
      stage.camera.getWorldDirection(facing)
      depth = hit.point.dot(facing)
      grip.copy(body.worldToLocal(point.copy(hit.point)))
      start.copy(grip)
      push.copy(hit.face.normal).multiplyScalar(-0.42)
      pull.set(0, 0, 0)
      held = true
      poke = 0.12
      sound('squish')
      return true
    },
    move: (ray) => {
      pull.copy(follow(ray, point)).sub(start)
      pull.setLength(1.15 * (1 - Math.exp(-pull.length() / 1.15)))
    },
    drop: () => {
      if (pull.length() > 0.25) sound('boing')
      held = false
    },
    hover: (ray) => ray.intersectObject(body, false).length > 0,
    tick: (dt) => {
      poke = Math.max(0, poke - dt)
      const pressed = held || poke > 0
      // A dent under the finger that turns into a stretch as you pull away.
      const stretch = clamp(pull.length() / 0.3, 0, 1)
      const tx = push.x * (1 - stretch) + pull.x
      const ty = push.y * (1 - stretch) + pull.y
      const tz = push.z * (1 - stretch) + pull.z
      const spread = 0.2 + stretch * 0.62
      const steps = Math.max(1, Math.ceil(dt / 0.009))
      const h = dt / steps
      let energy = 0
      for (let i = 0; i < n; i++) {
        const a = i * 3
        const dx = rest[a] - grip.x
        const dy = rest[a + 1] - grip.y
        const dz = rest[a + 2] - grip.z
        const near = pressed ? Math.exp(-(dx * dx + dy * dy + dz * dz) / spread) : 0
        // Feet stay put, the top wobbles most.
        const free = clamp((rest[a + 1] + 1.08) / 0.7, 0, 1)
        const gx = tx * near * free
        const gy = ty * near * free
        const gz = tz * near * free
        const stiff = 210 - free * 60 + near * 420
        const drag = 5.2 + near * 26
        for (let s = 0; s < steps; s++) {
          vel[a] += ((gx - off[a]) * stiff - vel[a] * drag) * h
          vel[a + 1] += ((gy - off[a + 1]) * stiff - vel[a + 1] * drag) * h
          vel[a + 2] += ((gz - off[a + 2]) * stiff - vel[a + 2] * drag) * h
          off[a] += vel[a] * h
          off[a + 1] += vel[a + 1] * h
          off[a + 2] += vel[a + 2] * h
        }
        energy = Math.max(energy, Math.abs(off[a]) + Math.abs(off[a + 1]) + Math.abs(off[a + 2]) + Math.abs(vel[a]) * 0.05)
        pos.setXYZ(i, rest[a] + off[a], rest[a + 1] + off[a + 1], rest[a + 2] + off[a + 2])
      }
      if (stage.still && !pressed) energy = 0
      if (energy < 0.002) {
        off.fill(0)
        vel.fill(0)
        if (!pressed) (pos.array as Float32Array).set(rest)
      }
      pos.needsUpdate = true
      shape.computeVertexNormals()
      face()
      const squint = pressed ? 0.22 : 1
      for (const e of eyes) {
        e.blink += (squint - e.blink) * Math.min(1, dt * 18)
        e.g.scale.y = e.blink
      }
      return energy >= 0.002 || pressed || eyes[0].blink < 0.98
    },
  }

  const normal = new Vector3()
  const forward = new Vector3(0, 0, 1)
  const face = () => {
    const normals = shape.attributes.normal
    for (const { g, at } of [...eyes, smile]) {
      g.position.fromBufferAttribute(pos, at)
      normal.fromBufferAttribute(normals, at)
      g.quaternion.setFromUnitVectors(forward, normal)
    }
  }
  face()
  await stage.ready()
  return { dispose: () => stage.dispose() }
}
