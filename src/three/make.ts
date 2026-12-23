import {
  type BufferGeometry,
  CanvasTexture,
  type ColorRepresentation,
  ExtrudeGeometry,
  type Material,
  Mesh,
  MeshPhysicalMaterial,
  type MeshPhysicalMaterialParameters,
  type Object3D,
  Path,
  RepeatWrapping,
  Shape,
  ShapeGeometry,
  SRGBColorSpace,
  type Texture,
  Vector2,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Stage } from './stage'

/** Small builders shared by every scene. */

export function mesh(geometry: BufferGeometry, material: Material | Material[], x = 0, y = 0, z = 0) {
  const m = new Mesh(geometry, material)
  m.position.set(x, y, z)
  m.castShadow = m.receiveShadow = true
  return m
}

export const plastic = (color: ColorRepresentation, extra: MeshPhysicalMaterialParameters = {}) =>
  new MeshPhysicalMaterial({ color, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.3, ...extra })

export const box = (w: number, h: number, d: number, r: number, material: Material | Material[], x = 0, y = 0, z = 0) =>
  mesh(new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2, h / 2, d / 2)), material, x, y, z)

export function roundRect<T extends Path>(path: T, w: number, h: number, r: number): T {
  const x = w / 2
  const y = h / 2
  path.moveTo(-x + r, -y)
  path.lineTo(x - r, -y)
  path.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false)
  path.lineTo(x, y - r)
  path.absarc(x - r, y - r, r, 0, Math.PI / 2, false)
  path.lineTo(-x + r, y)
  path.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false)
  path.lineTo(-x, -y + r)
  path.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false)
  return path
}

/** Rewrites UVs so an image covers the shape's w by h box exactly once. */
export function fitUv<T extends BufferGeometry>(geometry: T, w: number, h: number): T {
  const pos = geometry.attributes.position
  const uv = geometry.attributes.uv
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / h + 0.5)
  return geometry
}

/** A flat rounded panel facing +z. */
export const panel = (w: number, h: number, r: number, material: Material, x = 0, y = 0, z = 0) => {
  const m = mesh(fitUv(new ShapeGeometry(roundRect(new Shape(), w, h, r), 10), w, h), material, x, y, z)
  m.castShadow = false
  return m
}

/** A rounded slab, thickness centred on z = 0, with softened edges. */
export const slab = (w: number, h: number, d: number, r: number, material: Material | Material[], bevel = 0.02) => {
  const g = new ExtrudeGeometry(roundRect(new Shape(), w - bevel * 2, h - bevel * 2, Math.max(0.001, r - bevel)), {
    depth: d - bevel * 2,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 4,
    curveSegments: 12,
  })
  g.translate(0, 0, -(d - bevel * 2) / 2)
  return mesh(g, material)
}

/** A lit display: the image glows on its own and still catches reflections. */
export const display = (map: Texture, intensity = 0.95) =>
  new MeshPhysicalMaterial({
    color: 0x000000,
    emissive: 0xffffff,
    emissiveMap: map,
    emissiveIntensity: intensity,
    roughness: 0.2,
    clearcoat: 0.5,
    clearcoatRoughness: 0.08,
    envMapIntensity: 0.14,
  })

/** Draws a texture by hand. */
export function paint(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d')!)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

export function seeded(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), a | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Tileable paper surface as a normal map: soft blotches with fibres laid over
 * them, drawn as heights and then differentiated.
 */
export function paperGrain(repeat = 3) {
  const n = 256
  const rnd = seeded(11)
  const heights = document.createElement('canvas')
  heights.width = heights.height = n
  const c = heights.getContext('2d', { willReadFrequently: true })!
  c.fillStyle = '#808080'
  c.fillRect(0, 0, n, n)
  const wrapped = (x: number, y: number, r: number, draw: (x: number, y: number) => void) => {
    for (const ox of [-n, 0, n]) for (const oy of [-n, 0, n]) {
      if (x + ox > -r && x + ox < n + r && y + oy > -r && y + oy < n + r) draw(x + ox, y + oy)
    }
  }
  for (let i = 0; i < 260; i++) {
    const r = 5 + rnd() * 20
    const v = rnd() > 0.5 ? 255 : 0
    wrapped(rnd() * n, rnd() * n, r, (x, y) => {
      const g = c.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, `rgba(${v},${v},${v},0.1)`)
      g.addColorStop(1, `rgba(${v},${v},${v},0)`)
      c.fillStyle = g
      c.fillRect(x - r, y - r, r * 2, r * 2)
    })
  }
  for (let i = 0; i < 900; i++) {
    const a = rnd() * Math.PI
    const len = 6 + rnd() * 20
    const bend = (rnd() - 0.5) * 9
    c.strokeStyle = rnd() > 0.45 ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.14)'
    c.lineWidth = 0.6 + rnd() * 0.9
    wrapped(rnd() * n, rnd() * n, 30, (x, y) => {
      c.beginPath()
      c.moveTo(x, y)
      c.quadraticCurveTo(
        x + (Math.cos(a) * len) / 2 + bend,
        y + (Math.sin(a) * len) / 2 - bend,
        x + Math.cos(a) * len,
        y + Math.sin(a) * len,
      )
      c.stroke()
    })
  }
  const src = c.getImageData(0, 0, n, n).data
  const at = (x: number, y: number) => src[(((y + n) % n) * n + ((x + n) % n)) * 4]
  const out = c.createImageData(n, n)
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const dx = (at(x - 1, y) - at(x + 1, y)) / 90
      const dy = (at(x, y - 1) - at(x, y + 1)) / 90
      const l = Math.hypot(dx, dy, 1)
      const i = (y * n + x) * 4
      out.data[i] = (dx / l) * 127 + 128
      out.data[i + 1] = (-dy / l) * 127 + 128
      out.data[i + 2] = (1 / l) * 127 + 128
      out.data[i + 3] = 255
    }
  c.putImageData(out, 0, 0)
  const texture = new CanvasTexture(heights)
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.repeat.set(repeat, repeat)
  return texture
}

type Point = [number, number]

function simplify(points: Point[], tolerance: number): Point[] {
  if (points.length < 3) return points
  const [ax, ay] = points[0]
  const [bx, by] = points[points.length - 1]
  const len = Math.hypot(bx - ax, by - ay)
  let far = 0
  let index = 0
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = points[i]
    const d = len ? Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / len : Math.hypot(x - ax, y - ay)
    if (d > far) {
      far = d
      index = i
    }
  }
  if (far <= tolerance) return [points[0], points[points.length - 1]]
  return [...simplify(points.slice(0, index + 1), tolerance).slice(0, -1), ...simplify(points.slice(index), tolerance)]
}

/** Walks the edge of a mask and returns closed outlines in pixel space. */
function outlines(inside: (x: number, y: number) => boolean, w: number, h: number): Point[][] {
  const next = new Map<number, number[]>()
  const key = (x: number, y: number) => y * (w + 1) + x
  const edge = (x0: number, y0: number, x1: number, y1: number) => {
    const k = key(x0, y0)
    const list = next.get(k)
    if (list) list.push(key(x1, y1))
    else next.set(k, [key(x1, y1)])
  }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!inside(x, y)) continue
      if (!inside(x, y - 1)) edge(x, y, x + 1, y)
      if (!inside(x + 1, y)) edge(x + 1, y, x + 1, y + 1)
      if (!inside(x, y + 1)) edge(x + 1, y + 1, x, y + 1)
      if (!inside(x - 1, y)) edge(x, y + 1, x, y)
    }
  const loops: Point[][] = []
  for (const [start] of next) {
    let list = next.get(start)
    while (list?.length) {
      const loop: Point[] = []
      let at = start
      do {
        loop.push([at % (w + 1), Math.floor(at / (w + 1))])
        at = next.get(at)!.pop()!
      } while (at !== start && next.get(at)?.length)
      loops.push(loop)
      list = next.get(start)
    }
  }
  return loops
}

function smooth(loop: Point[], passes: number): Point[] {
  let p = loop
  for (let k = 0; k < passes; k++) {
    p = p.map(([x, y], i) => {
      const [px, py] = p[(i + p.length - 1) % p.length]
      const [nx, ny] = p[(i + 1) % p.length]
      return [(px + x * 2 + nx) / 4, (py + y * 2 + ny) / 4]
    })
  }
  return p
}

const area = (loop: Point[]) =>
  loop.reduce((sum, [x, y], i) => {
    const [nx, ny] = loop[(i + 1) % loop.length]
    return sum + x * ny - nx * y
  }, 0) / 2

/**
 * Turns any image with a transparent background into a thick, soft-edged piece
 * in the shape of its own outline, with a white die-cut border.
 */
export async function cutout(
  stage: Stage,
  url: string,
  size: number,
  { depth = 0.05, border = 0.03, material }: { depth?: number; border?: number; material?: (map: Texture) => Material } = {},
): Promise<Mesh> {
  const image = new Image()
  image.src = url
  await image.decode()
  const long = Math.max(image.naturalWidth, image.naturalHeight)
  const px = 384
  const pad = Math.ceil(border * px) + 2
  const iw = Math.round((image.naturalWidth / long) * px)
  const ih = Math.round((image.naturalHeight / long) * px)
  const w = iw + pad * 2
  const h = ih + pad * 2

  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const c = canvas.getContext('2d', { willReadFrequently: true })!
  if (border > 0) {
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2
      c.drawImage(image, pad + Math.cos(a) * border * px, pad + Math.sin(a) * border * px, iw, ih)
    }
    c.globalCompositeOperation = 'source-in'
    c.fillStyle = '#fdfcfa'
    c.fillRect(0, 0, w, h)
    c.globalCompositeOperation = 'source-over'
  }
  c.drawImage(image, pad, pad, iw, ih)

  // Trace at a third of the size: plenty for a silhouette, and quick.
  const step = 3
  const tw = Math.ceil(w / step)
  const th = Math.ceil(h / step)
  const data = c.getImageData(0, 0, w, h).data
  const inside = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < tw && y < th && data[(Math.min(h - 1, y * step + 1) * w + Math.min(w - 1, x * step + 1)) * 4 + 3] > 120
  const unit = size / px
  const toLocal = (loop: Point[]) =>
    simplify([...loop, loop[0]], 0.32)
      .slice(0, -1)
      .map(([x, y]) => new Vector2((x * step - w / 2) * unit, (h / 2 - y * step) * unit))

  const loops = outlines(inside, tw, th)
  const outers = loops.filter((l) => area(l) > 24).sort((a, b) => area(b) - area(a))
  const holes = loops.filter((l) => area(l) < -60)
  const shapes = outers.map((l) => new Shape(toLocal(smooth(l, 3))))
  if (shapes[0]) for (const l of holes) shapes[0].holes.push(new Path(toLocal(smooth(l, 3))))

  // Paint outwards under the art so the rounded edge never samples nothing.
  c.globalCompositeOperation = 'destination-over'
  c.fillStyle = '#fdfcfa'
  c.fillRect(0, 0, w, h)
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 8

  const bevel = Math.min(depth * 0.42, size * 0.02)
  const geometry = new ExtrudeGeometry(shapes, {
    depth: Math.max(0.002, depth - bevel * 2),
    bevelSize: bevel * 0.8,
    bevelOffset: -bevel * 0.8,
    bevelThickness: bevel,
    bevelSegments: 3,
    curveSegments: 1,
  })
  geometry.translate(0, 0, bevel)
  fitUv(geometry, w * unit, h * unit)
  const face = material?.(map) ?? new MeshPhysicalMaterial({ map, roughness: 0.38, clearcoat: 0.7, clearcoatRoughness: 0.25 })
  const m = mesh(geometry, face)
  stage.invalidate()
  return m
}

/**
 * Melts everything in a group that will never move on its own into one mesh
 * per material, so a set full of small parts costs a handful of draws.
 */
export function fuse<T extends Object3D>(group: T): T {
  group.updateMatrixWorld(true)
  const home = group.matrixWorld.clone().invert()
  const parts = new Map<Material, { shapes: BufferGeometry[]; cast: boolean }>()
  const used: Mesh[] = []
  group.traverse((node) => {
    const m = node as Mesh
    if (!m.isMesh || Array.isArray(m.material)) return
    const shape = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
    for (const name of Object.keys(shape.attributes)) if (!['position', 'normal', 'uv'].includes(name)) shape.deleteAttribute(name)
    shape.applyMatrix4(home.clone().multiply(m.matrixWorld))
    const entry = parts.get(m.material) ?? { shapes: [], cast: false }
    entry.shapes.push(shape)
    entry.cast ||= m.castShadow
    parts.set(m.material, entry)
    used.push(m)
  })
  for (const m of used) m.removeFromParent()
  for (const [material, { shapes, cast }] of parts) {
    const whole = mesh(mergeGeometries(shapes)!, material)
    whole.castShadow = cast
    group.add(whole)
  }
  return group
}

export function setPose(o: Object3D, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) {
  o.position.set(x, y, z)
  o.rotation.set(rx, ry, rz)
}
