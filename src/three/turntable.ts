import {
  CanvasTexture,
  CircleGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  Group,
  LatheGeometry,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  Plane,
  type Raycaster,
  SRGBColorSpace,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three'
import { Spring, clamp, ramp } from '@/lib/spring'
import { box, fuse, mesh, paint, plastic } from './make'
import { Stage } from './stage'

export interface Pressing {
  title: string
  artist: string
  cover: string
}

export interface Deck {
  /** Puts a record on. Resolves when the needle touches it. */
  load: (record: Pressing) => Promise<void>
  /** Runs or stops the platter. */
  run: (on: boolean) => void
  /** Lifts the arm off and brings the platter to a stop. */
  finish: () => void
  dispose: () => void
}

interface DeckEvents {
  onLost: () => void
  onTap: () => void
  /** Platter speed as a share of normal while a hand is on it, or null when let go. */
  onHand: (rate: number | null) => void
}

const RPM = (33.33 / 60) * Math.PI * 2
const TABLE = -0.42
const PLATTER = { x: -0.34, z: 0, y: 0.17, r: 1.12 }
const DISC = 1.06
const PIVOT = { x: 1.24, z: -0.62 }
const ARM_REST = 0.12
const ARM_IN = -0.46

/** Fine grooves with a few wider bands between songs, as roughness and height. */
function grooves() {
  const n = 1024
  return paint(n, n, (c) => {
    c.fillStyle = '#7a7a7a'
    c.fillRect(0, 0, n, n)
    for (let r = 178; r < 500; r += 1.7) {
      const gap = [246, 318, 372, 441].some((g) => Math.abs(r - g) < 3)
      c.strokeStyle = gap ? '#3a3a3a' : r % 3.4 < 1.7 ? '#a6a6a6' : '#666'
      c.lineWidth = 1.1
      c.beginPath()
      c.arc(n / 2, n / 2, r, 0, Math.PI * 2)
      c.stroke()
    }
  })
}

/** The sleeve art cropped to a round label, or a plain plum one with the name on it. */
async function label({ title, artist, cover }: Pressing) {
  const n = 512
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = n
  const c = canvas.getContext('2d')!
  const plain = () => {
    c.fillStyle = '#6b3853'
    c.fillRect(0, 0, n, n)
    c.fillStyle = '#fff'
    c.textAlign = 'center'
    c.font = '800 50px "Anek Latin Variable", sans-serif'
    c.fillText(title.slice(0, 17), n / 2, 156, 330)
    c.font = '500 34px "Anek Latin Variable", sans-serif'
    c.fillText(artist.split(',')[0], n / 2, 384, 300)
  }
  try {
    const image = new Image()
    image.crossOrigin = 'anonymous'
    image.referrerPolicy = 'no-referrer'
    image.src = cover
    await Promise.race([image.decode(), new Promise((_, no) => setTimeout(no, 2500))])
    c.drawImage(image, 0, 0, n, n)
  } catch {
    plain()
  }
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 8
  return map
}

/** A record player. Tap a sleeve and this is what it lands on. */
export async function createTurntable(canvas: HTMLCanvasElement, events: DeckEvents): Promise<Deck> {
  const stage = new Stage(canvas, {
    fov: 24,
    distance: 7.5,
    surface: 'floor',
    surfaceAt: TABLE,
    shadow: 0.3,
    rest: [0.74, -0.32],
    pitchRange: 0.4,
    lean: 0.05,
    orbit: true,
    aimAt: -0.05,
  })
  stage.onLost = events.onLost
  const deck = new Group()
  stage.pivot.add(deck)

  const silver = plastic(0xd9d9dc, { metalness: 0.55, roughness: 0.42, clearcoat: 0.2 })
  const dark = plastic(0x1c1b1f, { roughness: 0.5 })
  const chrome = plastic(0xf2f2f4, { metalness: 1, roughness: 0.16, clearcoat: 0.6 })
  const plum = plastic(0x6b3853, { roughness: 0.35 })

  deck.add(box(3.3, 0.34, 2.56, 0.09, dark, 0, -0.12, 0), box(3.3, 0.1, 2.56, 0.05, silver, 0, 0.075, 0))
  for (const x of [-1.35, 1.35]) for (const z of [-1, 1]) deck.add(mesh(new CylinderGeometry(0.17, 0.2, 0.15, 28), dark, x, -0.345, z))

  // Platter: a stepped rim with the strobe dots, and a felt mat.
  const platter = new Group()
  platter.position.set(PLATTER.x, 0, PLATTER.z)
  deck.add(platter)
  const rim = [[0, 0.12], [1.12, 0.12], [1.16, 0.135], [1.16, 0.215], [1.13, 0.232], [0, 0.232]].map(([x, y]) => new Vector2(x, y))
  platter.add(mesh(new LatheGeometry(rim, 96), silver))
  const dots = new Group()
  const dot = new CylinderGeometry(0.011, 0.011, 0.012, 8)
  dot.rotateZ(Math.PI / 2)
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2
    const m = mesh(dot, dark, Math.cos(a) * 1.161, 0.175, Math.sin(a) * 1.161)
    m.rotation.y = -a
    m.castShadow = false
    dots.add(m)
  }
  platter.add(fuse(dots))
  platter.add(mesh(new CylinderGeometry(1.09, 1.09, 0.014, 80), plastic(0x3a2430, { roughness: 1, clearcoat: 0 }), 0, 0.238, 0))
  platter.add(mesh(new CylinderGeometry(0.022, 0.026, 0.16, 20), chrome, 0, 0.3, 0))

  // The record itself. The anisotropic sheen is what makes it read as vinyl.
  const press = grooves()
  const vinyl = new MeshPhysicalMaterial({
    color: 0x0e0d10,
    roughness: 0.34,
    roughnessMap: press,
    bumpMap: press,
    bumpScale: 0.6,
    clearcoat: 0.55,
    clearcoatRoughness: 0.24,
    envMapIntensity: 1.5,
  })
  const record = new Group()
  record.visible = false
  deck.add(record)
  const disc = mesh(new CylinderGeometry(DISC, DISC, 0.022, 120), [dark, vinyl, dark])
  // Light off the grooves stays put while the record turns under it.
  const sheen = paint(512, 512, (c) => {
    const g = c.createConicGradient(0.5, 256, 256)
    for (const [at, a] of [[0, 0], [0.05, 0.5], [0.1, 0.12], [0.13, 0.3], [0.19, 0], [0.5, 0], [0.55, 0.42], [0.6, 0.1], [0.64, 0.24], [0.7, 0], [1, 0]]) g.addColorStop(at, `rgba(255,250,244,${a})`)
    c.fillStyle = g
    c.beginPath()
    c.arc(256, 256, 252, 0, Math.PI * 2)
    c.arc(256, 256, 92, 0, Math.PI * 2, true)
    c.fill()
  })
  const gleam = new MeshBasicMaterial({ map: sheen, transparent: true, depthWrite: false, opacity: 0.42 })
  const light = mesh(new CircleGeometry(DISC, 80), gleam)
  light.rotation.x = -Math.PI / 2
  light.castShadow = light.receiveShadow = false
  deck.add(light)
  const sticker = plastic(0xffffff, { roughness: 0.6, clearcoat: 0 })
  const paper = mesh(new CylinderGeometry(0.37, 0.37, 0.004, 64), [sticker, sticker, sticker], 0, 0.0125, 0)
  record.add(disc, paper)

  // Tonearm: an S of chrome on a gimbal, counterweight behind, cartridge in front.
  const arm = new Group()
  arm.position.set(PIVOT.x, 0.36, PIVOT.z)
  deck.add(arm)
  deck.add(mesh(new CylinderGeometry(0.27, 0.29, 0.08, 48), silver, PIVOT.x, 0.16, PIVOT.z))
  deck.add(mesh(new CylinderGeometry(0.11, 0.13, 0.2, 32), dark, PIVOT.x, 0.24, PIVOT.z))
  const tilt = new Group()
  arm.add(tilt)
  const bend = [[0, 0, 0], [0, 0, 0.5], [0.03, 0, 0.8], [-0.03, 0, 1.15], [-0.12, -0.02, 1.42]].map(([x, y, z]) => new Vector3(x, y, z))
  tilt.add(mesh(new TubeGeometry(new CatmullRomCurve3(bend), 60, 0.026, 14), chrome))
  const back = new CylinderGeometry(0.03, 0.03, 0.4, 16)
  back.rotateX(Math.PI / 2)
  const weight = new CylinderGeometry(0.1, 0.1, 0.17, 36)
  weight.rotateX(Math.PI / 2)
  tilt.add(mesh(back, chrome, 0, 0, -0.18), mesh(weight, silver, 0, 0, -0.31), box(0.17, 0.12, 0.17, 0.03, dark, 0, 0, 0))
  const head = box(0.1, 0.05, 0.24, 0.018, plum, -0.155, -0.035, 1.53)
  head.rotation.y = -0.32
  const stylus = box(0.02, 0.055, 0.02, 0.004, chrome, -0.18, -0.075, 1.6)
  tilt.add(head, stylus)

  // Start button and pitch slider.
  const button = box(0.3, 0.05, 0.3, 0.03, silver, -1.38, 0.14, 1.03)
  deck.add(button)
  const lamp = new MeshPhysicalMaterial({ color: 0x331018, emissive: 0xff5a4a, emissiveIntensity: 0 })
  deck.add(mesh(new CylinderGeometry(0.03, 0.03, 0.03, 20), lamp, -1.08, 0.135, 1.12))
  deck.add(box(0.05, 0.012, 0.78, 0.006, dark, 1.42, 0.128, 0.66), box(0.15, 0.06, 0.08, 0.018, dark, 1.42, 0.15, 0.6))
  const ring = mesh(new TorusGeometry(0.14, 0.012, 10, 40), dark, 1.06, 0.13, 1.02)
  ring.rotation.x = Math.PI / 2
  deck.add(ring, mesh(new CylinderGeometry(0.12, 0.13, 0.08, 40), silver, 1.06, 0.16, 1.02))

  let speed = 0
  let running = false
  let hand: { angle: number; at: number; rate: number } | null = null
  const swing = new Spring(ARM_REST, 34, 10)
  const lift = new Spring(1, 120, 17)
  const press2 = new Spring(0, 400, 22)
  // 0 is up and out of sight, 1 is on the spindle, 2 has gone off to the side.
  let place = 0
  let to = 0
  let playing = 0
  let waiting: (() => void)[] = []

  const settle = (ready: () => boolean) =>
    new Promise<void>((resolve) => {
      const check = () => {
        if (!ready()) return
        waiting = waiting.filter((w) => w !== check)
        resolve()
      }
      waiting.push(check)
      // Never leave the music waiting on an animation that is not being drawn.
      setTimeout(() => {
        waiting = waiting.filter((w) => w !== check)
        resolve()
      }, 1600)
      stage.invalidate()
    })

  const flat = new Plane(new Vector3(0, 1, 0), 0)
  const spot = new Vector3()
  const angleAt = (ray: Raycaster) => {
    flat.constant = -0.25
    if (!ray.ray.intersectPlane(flat, spot)) return null
    stage.pivot.worldToLocal(spot)
    const x = spot.x - PLATTER.x
    const z = spot.z - PLATTER.z
    return { angle: Math.atan2(-z, x), r: Math.hypot(x, z) }
  }

  const pose = () => {
    const down = ramp(place, 0, 1)
    const off = ramp(place, 1, 2)
    record.visible = place > 0.01 && place < 1.99
    record.position.set(PLATTER.x - off * 2.6, 0.257 + (1 - down) * 0.95 + Math.sin(off * Math.PI * 0.5) * 0.9, 0)
    record.rotation.set((1 - down) * 0.5, platter.rotation.y, off * 0.55)
    light.visible = record.visible && place > 0.98 && place < 1.02
    light.position.set(PLATTER.x, 0.2695, 0)
    record.scale.setScalar(Math.max(0.001, ramp(place, 0, 0.3) * (1 - ramp(place, 1.6, 2))))
    arm.rotation.y = swing.value - playing * 0.16
    tilt.rotation.x = 0.045 - lift.value * 0.13
    button.position.y = 0.14 - press2.value * 0.03
  }

  stage.handlers = {
    grab: (ray) => {
      const at = angleAt(ray)
      if (!at || at.r > PLATTER.r) return false
      hand = { angle: at.angle, at: performance.now(), rate: 0 }
      return true
    },
    move: (ray) => {
      const at = angleAt(ray)
      if (!hand || !at) return
      let turn = at.angle - hand.angle
      turn -= Math.round(turn / (Math.PI * 2)) * Math.PI * 2
      platter.rotation.y += turn
      const now = performance.now()
      const gap = Math.max(6, now - hand.at) / 1000
      hand = { angle: at.angle, at: now, rate: hand.rate * 0.5 + (-turn / gap / RPM) * 0.5 }
      speed = clamp(hand.rate * RPM, -30, 30)
      events.onHand(hand.rate)
    },
    drop: () => {
      hand = null
      events.onHand(null)
    },
    tap: (ray) => {
      const at = angleAt(ray)
      if (at && Math.abs(at.r) < 2.4) {
        press2.velocity = 14
        events.onTap()
      }
    },
    hover: (ray) => {
      const at = angleAt(ray)
      return Boolean(at && at.r < PLATTER.r)
    },
    tick: (dt) => {
      let moving = [swing.step(dt), lift.step(dt), press2.step(dt)].some(Boolean)
      if (place < to) {
        place = Math.min(to, place + dt * (place >= 1 ? 2.6 : 2.1))
        moving = true
      }
      if (hand) {
        // A hand resting still holds the platter still.
        if (performance.now() - hand.at > 70 && hand.rate) {
          hand.rate = 0
          speed = 0
          events.onHand(0)
        }
        moving = true
      } else {
        const want = running ? RPM : 0
        speed += (want - speed) * (1 - Math.exp(-(running ? 5 : 2.2) * dt))
        if (Math.abs(speed) < 0.01) speed = 0
        if (!stage.still) platter.rotation.y -= speed * dt
      }
      if (running && lift.target === 0) playing = Math.min(1, playing + dt / 30)
      lamp.emissiveIntensity += ((running ? 1.4 : 0) - lamp.emissiveIntensity) * Math.min(1, dt * 8)
      pose()
      waiting.forEach((check) => check())
      return moving || running || Math.abs(speed) > 0
    },
    resize: (w, h) => {
      stage.distance = 7.5 * Math.max(1, 1.42 / (w / h))
    },
  }
  pose()
  await stage.ready()

  let turn = 0
  return {
    async load(next) {
      const mine = ++turn
      const art = label(next)
      lift.target = 1
      swing.target = ARM_REST
      if (place > 0.5) {
        to = 2
        await settle(() => place >= 2 && swing.value > ARM_REST - 0.08)
        if (mine !== turn) return
      }
      const map = await art
      if (mine !== turn) return map.dispose()
      sticker.map?.dispose()
      sticker.map = map
      sticker.needsUpdate = true
      place = 0
      playing = 0
      to = 1
      running = true
      await settle(() => place >= 1)
      if (mine !== turn) return
      swing.target = ARM_IN
      await settle(() => swing.value < ARM_IN + 0.03)
      if (mine !== turn) return
      lift.target = 0
      await settle(() => lift.value < 0.08)
    },
    run(on) {
      running = on
      stage.invalidate()
    },
    finish() {
      turn++
      running = false
      lift.target = 1
      swing.target = ARM_REST
      stage.invalidate()
    },
    dispose: () => stage.dispose(),
  }
}
