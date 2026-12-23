import { BoxGeometry, ExtrudeGeometry, Group, type Mesh, Path, Shape, SphereGeometry } from 'three'
import { mesh, paint, plastic, seeded, slab } from '../make'
import { FLOOR, block, drum, stand } from '../set'
import { fitUv } from '../make'
import { Spring } from '@/lib/spring'
import { phone } from './phone'
import type { BuildToy } from './types'

const S = 256

const veins = (base: string, line: string, seed: number) =>
  paint(S, S, (c) => {
    const rnd = seeded(seed)
    c.fillStyle = base
    c.fillRect(0, 0, S, S)
    c.filter = 'blur(1px)'
    for (let i = 0; i < 16; i++) {
      c.strokeStyle = line
      c.globalAlpha = 0.1 + rnd() * 0.45
      c.lineWidth = 0.6 + rnd() * 3
      let x = rnd() * S * 1.4 - S * 0.4
      let y = -10
      c.beginPath()
      c.moveTo(x, y)
      while (y < S + 10) {
        x += 6 + (rnd() - 0.35) * 22
        y += 6 + rnd() * 18
        c.lineTo(x, y)
      }
      c.stroke()
    }
  })

const grain = (base: string, line: string, seed: number) =>
  paint(S, S, (c) => {
    const rnd = seeded(seed)
    c.fillStyle = base
    c.fillRect(0, 0, S, S)
    for (let i = 0; i < 70; i++) {
      c.fillStyle = line
      c.globalAlpha = 0.05 + rnd() * 0.16
      c.fillRect(0, rnd() * S, S, 1 + rnd() * 7)
    }
  })

const tiles = (base: string, glaze: string, seed: number) =>
  paint(S, S, (c) => {
    const rnd = seeded(seed)
    c.fillStyle = '#d9d4c8'
    c.fillRect(0, 0, S, S)
    const n = 4
    const p = S / n
    for (let i = 0; i < n * n; i++) {
      c.fillStyle = base
      c.globalAlpha = 1
      c.fillRect((i % n) * p + 3, Math.floor(i / n) * p + 3, p - 6, p - 6)
      c.fillStyle = glaze
      c.globalAlpha = rnd() * 0.45
      c.fillRect((i % n) * p + 3, Math.floor(i / n) * p + 3, p - 6, p - 6)
    }
  })

/** Tap to deal the samples round: marble, travertine, zellige, sage, clay. */
export const materia: BuildToy = (stage, tone) => {
  const object = new Group()
  const { group } = phone(stage.texture('/3d/materia-search.webp'), 0xb9694a)
  group.position.set(-0.52, 0.05, 0.28)
  group.scale.setScalar(1.12)
  group.rotation.set(-0.06, 0.12, 0.07)
  object.add(group)

  const finishes = [
    plastic(0xffffff, { map: veins('#f1eee8', '#8d8a86', 3), roughness: 0.12, clearcoat: 1 }),
    plastic(0xffffff, { map: grain('#d8c08d', '#8f6d38', 9), roughness: 0.6, clearcoat: 0 }),
    plastic(0xffffff, { map: tiles('#1d3f86', '#6fa0ee', 21), roughness: 0.1, clearcoat: 1 }),
    plastic(0xffffff, { map: grain('#7fae8c', '#4f7d61', 14), roughness: 0.75, clearcoat: 0 }),
    plastic(0xffffff, { map: tiles('#c96f4c', '#f0a884', 33), roughness: 0.45, clearcoat: 0.2 }),
  ]
  const samples = finishes.map((f, i) => {
    const m: Mesh = slab(0.98, 0.98, 0.075, 0.03, f, 0.012)
    fitUv(m.geometry, 0.98, 0.98)
    object.add(m)
    return { m, at: new Spring(i, 46, 10 - i * 0.5), hop: new Spring(0, 90, 9) }
  })

  const place = (m: Mesh, at: number, hop: number) => {
    // A hand of samples fanned out behind the phone.
    const n = samples.length
    const k = ((at % n) + n) % n
    const back = k > n - 1 ? n - 1 - (k - (n - 1)) * (n - 1) : k
    const a = 0.62 - back * 0.34
    m.position.set(0.12 + Math.sin(-a) * -0.95 + back * 0.17, -0.42 + Math.cos(a) * 0.72 - back * 0.13, 0.12 - back * 0.11 + hop)
    m.rotation.set(-0.05, -0.1, -0.5 + a * 0.9 - 0.12)
  }
  object.scale.setScalar(0.94)
  object.position.set(-0.42, FLOOR + 1.12, 0.5)

  // A corner of a room that wears whichever sample is on top.
  const set = new Group()
  const wear: { m: Mesh; offset: number }[] = []
  const worn = (m: Mesh, offset: number) => {
    wear.push({ m, offset })
    return m
  }
  const wall = new Shape()
  wall.moveTo(-1.05, 0)
  wall.lineTo(1.05, 0)
  wall.lineTo(1.05, 2.75)
  wall.lineTo(-1.05, 2.75)
  const way = new Path()
  way.moveTo(-0.5, 0.0)
  way.lineTo(-0.5, 1.55)
  way.absarc(0, 1.55, 0.5, Math.PI, 0, true)
  way.lineTo(0.5, 0.0)
  wall.holes.push(way)
  const arch = new ExtrudeGeometry(wall, { depth: 0.3, bevelEnabled: false, curveSegments: 40 })
  set.add(stand(0.55, -2.0, -0.12, mesh(arch, tone(0.08))))
  set.add(stand(0.6, -1.5, -0.12, block(1.5, 0.12, 0.4, tone(0.16)), block(1.2, 0.24, 0.3, tone(0.16))))
  const seat = new Group()
  seat.add(worn(mesh(new BoxGeometry(1.2, 0.36, 0.95), finishes[0], 0, 0.42, 0), 0))
  seat.add(worn(mesh(new BoxGeometry(1.2, 0.72, 0.26), finishes[0], 0, 0.86, -0.42), 0))
  for (const x of [-0.7, 0.7]) seat.add(worn(mesh(new BoxGeometry(0.2, 0.72, 1.1), finishes[2], x, 0.48, -0.04), 2))
  for (const x of [-0.66, 0.66]) for (const z of [-0.45, 0.4]) seat.add(drum(0.04, 0.13, tone(-0.5)).translateX(x).translateZ(z))
  set.add(stand(1.72, -0.55, -0.6, seat))
  set.add(stand(1.28, 0.9, 0, worn(drum(0.36, 0.5, finishes[1]), 1), worn(mesh(new SphereGeometry(0.25, 40, 28), finishes[4], 0, 0.75, 0), 4)))
  let top = 0
  const dress = () => wear.forEach(({ m, offset }) => (m.material = finishes[(top + offset) % finishes.length]))
  const pose = () => samples.forEach(({ m, at, hop }) => place(m, at.value, hop.value))
  pose()

  return {
    object,
    set,
    sound: 'stone',
    rest: [0.3, -0.26],
    tap() {
      top += finishes.length - 1
      dress()
      samples.forEach((s, i) => {
        s.at.target += 1
        if (stage.still) s.at.set(s.at.target)
        else s.hop.velocity = 1.6 + i * 0.35
      })
    },
    tick(dt) {
      let moving = false
      for (const s of samples) {
        if (s.at.step(dt)) moving = true
        if (s.hop.step(dt)) moving = true
      }
      pose()
      return moving
    },
  }
}
