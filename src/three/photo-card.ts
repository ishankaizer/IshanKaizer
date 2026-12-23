import { sound } from '@/lib/sound'
import {
  BoxGeometry,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  Path,
  Plane,
  PlaneGeometry,
  type Raycaster,
  Shape,
  Vector3,
} from 'three'
import { cutout, fitUv, mesh, paint, panel, paperGrain, plastic, roundRect } from './make'
import { Spring } from '@/lib/spring'
import { Stage } from './stage'

const W = 2.3
const H = (W * 1074) / 818
const DEPTH = 0.22
/** The window in the scanned card, as fractions of it. */
const WIN = { x: 0.033, y: 0.1555, w: 0.907, h: 0.693 }
const WALL = -0.85
const STORE = 'hero-stickers'

type Side = 'front' | 'back' | 'wall'
type Spot = [side: Side, x: number, y: number, turn: number]

interface Piece {
  id: string
  /** Where its picture is, if not with the other stickers. */
  src?: string
  size: number
  spot: Spot
}

/** Where everything starts. x and y are in card units from its centre. */
const PIECES: Piece[] = [
  { id: 'star', size: 0.68, spot: ['front', -0.98, 1.2, 0.2] },
  { id: 'tiger-small', size: 0.62, spot: ['front', 0.86, -1.18, -0.12] },
  { id: 'worm-03', size: 0.72, spot: ['front', -0.66, -1.24, 0.12] },
  { id: 'bird-label', src: '/labels/bird.webp', size: 0.78, spot: ['wall', 1.62, 0.92, -0.18] },
  { id: 'shark', size: 0.72, spot: ['wall', 1.66, -0.35, 0.14] },
  { id: 'lion-label', src: '/labels/lion.webp', size: 0.74, spot: ['back', 0.62, -0.92, 0.16] },
  { id: 'parrot-label', src: '/labels/parrot.webp', size: 0.74, spot: ['back', -0.62, 0.95, -0.12] },
]

const isSpot = (v: unknown): v is Spot =>
  Array.isArray(v) && ['front', 'back', 'wall'].includes(v[0] as string) && v.slice(1).every((n) => Number.isFinite(n)) && v.length === 4

function restore(): Record<string, Spot> {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(STORE) ?? '{}')
    if (!saved || typeof saved !== 'object') return {}
    return Object.fromEntries(Object.entries(saved).filter(([, v]) => isSpot(v)))
  } catch {
    return {}
  }
}

export interface PhotoCard {
  flip: () => void
  reset: () => void
  dispose: () => void
}

/**
 * The hero photo as a shadow box: the scanned 1979 card is a thick frame, the
 * bar is its back wall, and he stands between the two. Stickers can be peeled
 * off and pressed onto the front, the back, or the wall behind.
 */
export async function createPhotoCard(
  canvas: HTMLCanvasElement,
  { onLost, onMoved }: { onLost: () => void; onMoved: (moved: boolean) => void },
): Promise<PhotoCard> {
  const stage = new Stage(canvas, {
    fov: 24,
    distance: 10,
    surface: 'wall',
    surfaceAt: WALL,
    shadow: 0.3,
    rest: [0.02, -0.22],
    snap: Math.PI,
    lean: 0.13,
    pitchRange: 0.5,
  })
  stage.onLost = onLost
  const card = stage.pivot
  const grain = paperGrain(2)
  const stock = new MeshPhysicalMaterial({ color: 0xd9ccb1, roughness: 0.85, normalMap: grain })

  const frame = roundRect(new Shape(), W - 0.012, H - 0.012, 0.06)
  const wx = (WIN.x + WIN.w / 2 - 0.5) * W
  const wy = (0.5 - WIN.y - WIN.h / 2) * H
  const ww = WIN.w * W
  const wh = WIN.h * H
  const window_ = new Path()
  window_.moveTo(wx - ww / 2, wy - wh / 2)
  window_.lineTo(wx - ww / 2, wy + wh / 2)
  window_.lineTo(wx + ww / 2, wy + wh / 2)
  window_.lineTo(wx + ww / 2, wy - wh / 2)
  window_.closePath()
  frame.holes.push(window_)
  const frameGeometry = new ExtrudeGeometry(frame, { depth: DEPTH, bevelEnabled: false, curveSegments: 10 })
  frameGeometry.translate(0, 0, -DEPTH / 2)
  fitUv(frameGeometry, W, H)
  const scan = stage.texture('/hero/polaroid.webp')
  const printed = new MeshPhysicalMaterial({ map: scan, roughness: 0.72, normalMap: grain, clearcoat: 0.12 })
  card.add(mesh(frameGeometry, [printed, stock]))

  // object-top cover crop, same as the flat version of this photo.
  const cover = (wh / ww) * (900 / 1183)
  const crop = (url: string) => {
    const t = stage.texture(url)
    t.repeat.set(1, cover)
    t.offset.set(0, 1 - cover)
    return t
  }
  const room = mesh(
    new PlaneGeometry(ww * 1.02, wh * 1.02),
    new MeshPhysicalMaterial({ map: crop('/3d/hero-room.webp'), roughness: 0.6 }),
    wx,
    wy,
    -DEPTH / 2 + 0.012,
  )
  const person = mesh(
    new PlaneGeometry(ww, wh),
    new MeshPhysicalMaterial({ map: crop('/3d/hero-person.webp'), roughness: 0.6, alphaTest: 0.5 }),
    wx,
    wy,
    0.035,
  )
  card.add(room, person)
  // The scratches of the scan, floating on the glass.
  const glass = mesh(
    new PlaneGeometry(W, H),
    new MeshPhysicalMaterial({ map: scan, transparent: true, opacity: 0.75, roughness: 0.25, depthWrite: false }),
    0,
    0,
    DEPTH / 2 + 0.002,
  )
  glass.castShadow = glass.receiveShadow = false
  card.add(glass)

  await Promise.allSettled([document.fonts.load('40px "Patrick Hand"')])
  const back = paint(820, 1076, (c) => {
    c.fillStyle = '#dccfb4'
    c.fillRect(0, 0, 820, 1076)
    c.fillStyle = 'rgba(96, 78, 48, 0.07)'
    for (let i = 0; i < 60; i++) c.fillRect((i * 137) % 820, (i * 311) % 1076, 40 + ((i * 53) % 130), 2)
    c.save()
    c.translate(96, 560)
    c.rotate(-0.05)
    c.fillStyle = '#34406e'
    c.font = '92px "Patrick Hand", sans-serif'
    c.fillText('Ishan Kaizer', 0, 0)
    c.font = '54px "Patrick Hand", sans-serif'
    c.fillText('Bengaluru, India', 6, 76)
    c.restore()
  })
  const reverse = panel(W - 0.012, H - 0.012, 0.06, new MeshPhysicalMaterial({ map: back, roughness: 0.88, normalMap: grain }), 0, 0, -DEPTH / 2 - 0.001)
  reverse.rotation.y = Math.PI
  card.add(reverse)

  const tape = mesh(
    new BoxGeometry(0.78, 0.23, 0.006),
    plastic(0xf6efd9, { transparent: true, opacity: 0.72, roughness: 0.5 }),
    0.02,
    H / 2 - 0.03,
    DEPTH / 2 + 0.01,
  )
  tape.rotation.z = -0.05
  card.add(tape)

  // Invisible slab the stickers are pressed onto.
  const target = new Mesh(new BoxGeometry(W, H, DEPTH), new MeshBasicMaterial({ visible: false }))
  card.add(target)

  const wall = new Group()
  stage.scene.add(wall)
  let wallScale = 1
  const saved = restore()
  const pieces = await Promise.all(
    PIECES.map(async (piece) => {
      const art = await cutout(stage, piece.src ?? `/likes/stickers/${piece.id}.webp`, piece.size, { depth: 0.075, border: 0.032 })
      const holder = new Group()
      holder.add(art)
      const unit = { ...piece, holder, art, at: saved[piece.id] ?? piece.spot, lift: new Spring(0, 210, 17), wobble: new Spring(0, 150, 9) }
      return unit
    }),
  )
  type Unit = (typeof pieces)[number]

  const seat = (unit: Unit, order = 0) => {
    const [side, x, y, turn] = unit.at
    const h = unit.holder
    // Later pieces sit a hair higher so overlapping ones never flicker.
    const above = order * 0.004
    if (side === 'wall') {
      wall.add(h)
      h.position.set(x * wallScale, y, WALL + 0.012 + above)
      h.rotation.set(0, 0, turn)
    } else {
      card.add(h)
      const s = side === 'front' ? 1 : -1
      h.position.set(x * s, y, s * (DEPTH / 2 + 0.008 + above))
      h.rotation.set(0, side === 'front' ? 0 : Math.PI, turn * s)
    }
  }
  pieces.forEach(seat)
  const moved = () => pieces.some((p) => p.at.some((v, i) => v !== p.spot[i]))
  const save = () => {
    try {
      localStorage.setItem(STORE, JSON.stringify(Object.fromEntries(pieces.map((p) => [p.id, p.at]))))
    } catch {
      /* private mode: the stickers simply start over next time */
    }
    onMoved(moved())
  }
  onMoved(moved())

  let held: Unit | undefined
  let top = pieces.length
  const plane = new Plane(new Vector3(0, 0, 1), -0.75)
  const hit = new Vector3()
  const goal = new Vector3()
  const pick = (ray: Raycaster): Unit | undefined => {
    const found = ray.intersectObjects([target, ...pieces.map((p) => p.art)], false)[0]
    return pieces.find((p) => p.art === found?.object)
  }

  stage.handlers = {
    hover: (ray) => Boolean(pick(ray)),
    grab: (ray) => {
      held = pick(ray)
      if (!held) return false
      stage.scene.attach(held.holder)
      ray.ray.intersectPlane(plane, goal)
      held.lift.target = 1
      sound('peel')
      if (!stage.still) held.wobble.velocity = 3
      return true
    },
    move: (ray) => {
      ray.ray.intersectPlane(plane, goal)
    },
    drop: () => {
      const unit = held
      if (!unit) return
      held = undefined
      unit.lift.target = 0
      sound('pop')
      if (!stage.still) unit.wobble.velocity = -4
      const from = stage.camera.position
      const ray = stage.rayTo(goal)
      const onCard = ray.intersectObject(target, false).find((i) => Math.abs(i.face?.normal.z ?? 0) > 0.5)
      if (onCard) {
        const p = card.worldToLocal(onCard.point.clone())
        const side: Side = (onCard.face?.normal.z ?? 1) > 0 ? 'front' : 'back'
        unit.at = [side, side === 'front' ? p.x : -p.x, p.y, unit.at[3]]
      } else {
        // Follow the line of sight down to the wall, but stay on screen.
        const k = (from.z - WALL) / (from.z - goal.z)
        const halfH = Math.tan((stage.camera.fov * Math.PI) / 360) * (from.z - WALL) - 0.3
        const halfW = halfH * stage.camera.aspect - 0.1
        hit.set(from.x + (goal.x - from.x) * k, from.y + (goal.y - from.y) * k, 0)
        unit.at = [
          'wall',
          Math.max(-halfW, Math.min(halfW, hit.x)) / wallScale,
          Math.max(-halfH, Math.min(halfH, hit.y)),
          unit.at[3],
        ]
      }
      seat(unit, (top += 1) % 60)
      save()
    },
    // Tapping a sticker without dragging it should not flip the card.
    tap: (ray) => {
      if (pick(ray)) return
      sound('paper')
      stage.yaw.target += Math.PI
    },
    tick: (dt) => {
      let moving = false
      for (const unit of pieces) {
        if (unit.lift.step(dt)) moving = true
        if (unit.wobble.step(dt)) moving = true
        unit.art.position.z = unit.lift.value * 0.05
        unit.art.scale.setScalar(1 + unit.lift.value * 0.1)
        unit.art.rotation.set(-unit.lift.value * 0.22 + unit.wobble.value * 0.3, unit.wobble.value * 0.45, 0)
      }
      if (held) {
        const h = held.holder
        const k = 1 - Math.exp(-26 * dt)
        const dx = goal.x - h.position.x
        h.position.lerp(goal, k)
        h.rotation.x += (0 - h.rotation.x) * k
        h.rotation.y += (0 - h.rotation.y) * k
        h.rotation.z += (held.at[3] - dx * 0.5 - h.rotation.z) * k
        moving = moving || Math.abs(dx) > 0.001 || h.position.distanceTo(goal) > 0.002
      }
      return moving
    },
    resize: (w, h) => {
      const aspect = w / h
      stage.camera.position.z = 10 * Math.max(1, 0.86 / aspect)
      // Keep the loose stickers inside the frame on narrow screens.
      const halfW = Math.tan((stage.camera.fov * Math.PI) / 360) * (stage.camera.position.z - WALL) * aspect
      wallScale = Math.min(1.15, (halfW - 0.34) / 1.64)
      pieces.forEach((p, i) => p !== held && p.at[0] === 'wall' && seat(p, i))
    },
  }

  await stage.ready()
  if (!stage.still) {
    stage.yaw.value = -1.1
    stage.yaw.velocity = 1
  }

  return {
    flip: () => {
      stage.yaw.target += Math.PI
      stage.invalidate()
    },
    reset: () => {
      pieces.forEach((p, i) => {
        p.at = p.spot
        if (!stage.still) p.wobble.velocity = 3
        seat(p, i)
      })
      save()
      stage.invalidate()
    },
    dispose: () => stage.dispose(),
  }
}
