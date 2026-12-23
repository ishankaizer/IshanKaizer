import { sound } from '@/lib/sound'
import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  DoubleSide,
  LinearMipmapLinearFilter,
  Mesh,
  PerspectiveCamera,
  Scene,
  ShaderMaterial,
  WebGLRenderer,
} from 'three'
import { clamp } from '@/lib/spring'

/**
 * The end of the receipt as a sheet of paper you can tear off.
 *
 * The sheet is a grid of points held together by links that barely stretch and
 * resist bending. Its top row hangs from the perforation; when a pull strains
 * one of those points too far it lets go, and its neighbours go more easily
 * after that, so the tear runs along the holes from the side being pulled.
 *
 * One unit is one CSS pixel, with the origin at the middle of the perforation
 * and y pointing up. Lying flat it is lit exactly like the picture of paper
 * above it, so the join does not show.
 */

const COLS = 33
const ROWS = 11
const N = COLS * ROWS
const STEP = 1 / 120
const PASSES = 18
const EYE = 1300

/** Links between points: across, down, diagonal, and two apart against bending. */
const LINKS: [number, number, number][] = []
for (let r = 0; r < ROWS; r++)
  for (let c = 0; c < COLS; c++) {
    const link = (dc: number, dr: number, k: number) => {
      const [c2, r2] = [c + dc, r + dr]
      if (c2 >= 0 && c2 < COLS && r2 < ROWS) LINKS.push([r * COLS + c, r2 * COLS + c2, k])
    }
    link(1, 0, 1)
    link(0, 1, 1)
    link(1, 1, 0.8)
    link(-1, 1, 0.8)
    link(2, 0, 0.3)
    link(0, 2, 0.3)
    link(5, 0, 0.09)
    link(0, 4, 0.05)
  }

export interface Stub {
  grab: (x: number, y: number) => void
  move: (x: number, y: number) => void
  /** Lets go. Returns true if the piece had come off. */
  drop: () => boolean
  /** Lifts the paper a little under a passing pointer; null when it leaves. */
  hover: (x: number | null, y?: number) => void
  /** Tears it off by itself, for a tap or the keyboard. */
  pull: () => void
  dispose: () => void
}

interface Options {
  /** Draws the printed face at the size given, in device pixels. */
  print: (width: number, height: number, scale: number) => Promise<HTMLCanvasElement>
  /** The flat stub on the page, which the sheet covers exactly. */
  target: HTMLElement
}

const VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal2;
  varying float vY;
  void main() {
    vUv = uv;
    vNormal2 = normal;
    vY = position.y;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const PAPER = /* glsl */ `
  uniform sampler2D map;
  uniform float fade;
  uniform float feeding;
  varying vec2 vUv;
  varying vec3 vNormal2;
  varying float vY;
  const vec3 LIGHT = normalize(vec3(-0.5, 0.62, 0.72));
  void main() {
    if (feeding > 0.5 && vY > 0.0) discard;
    vec4 ink = texture2D(map, vUv);
    if (ink.a < 0.03) discard;
    vec3 n = normalize(vNormal2) * (gl_FrontFacing ? 1.0 : -1.0);
    // The back is bare, with the print just showing through.
    vec3 bare = vec3(0.915, 0.905, 0.875);
    vec3 face = gl_FrontFacing ? ink.rgb : mix(bare, ink.rgb, 0.1);
    float lit = dot(n, LIGHT) - LIGHT.z;
    float sheen = pow(max(0.0, dot(reflect(-LIGHT, n), vec3(0.0, 0.0, 1.0))), 14.0) - pow(max(0.0, reflect(-LIGHT, vec3(0.0, 0.0, 1.0)).z), 14.0);
    vec3 color = face * (1.0 + max(lit, 0.0) * 0.16 + max(min(lit, 0.0) * 0.72, -0.56)) + max(sheen, 0.0) * 0.03;
    gl_FragColor = vec4(color, ink.a * fade);
  }
`

const SHADOW_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying float vLift;
  varying float vY;
  void main() {
    float lift = max(position.z, 0.0);
    vLift = lift;
    // Slightly larger than the sheet, so its soft edge has room.
    vUv = (uv - 0.5) * vec2(1.08, 1.24) + 0.5;
    vec3 p = position + vec3((uv - 0.5) * vec2(0.08, 0.24) * vec2(SIZE), 0.0);
    p.xy += vec2(0.42, -0.55) * (lift + 5.0);
    p.z = -1.0;
    vY = position.y;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`

const SHADOW = /* glsl */ `
  uniform float fade;
  uniform float feeding;
  uniform vec2 size;
  varying vec2 vUv;
  varying float vLift;
  varying float vY;
  void main() {
    if (feeding > 0.5 && vY > 0.0) discard;
    // Wider and fainter the further the paper is from the page.
    float soft = 7.0 + vLift * 0.3;
    vec2 d = min(vUv, 1.0 - vUv) * size;
    float edge = smoothstep(-soft, soft, d.x) * smoothstep(-soft, soft, d.y);
    gl_FragColor = vec4(0.07, 0.06, 0.09, edge * fade * 0.4 / (1.0 + vLift * 0.012));
  }
`

export async function createStub(canvas: HTMLCanvasElement, { print, target }: Options): Promise<Stub> {
  const width = target.offsetWidth
  const height = target.offsetHeight
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const face = await print(width, height, dpr)

  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, failIfMajorPerformanceCaveat: true })
  renderer.debug.checkShaderErrors = import.meta.env.DEV
  renderer.setPixelRatio(dpr)
  const scene = new Scene()
  const camera = new PerspectiveCamera(50, 1, 100, 4000)

  const map = new CanvasTexture(face)
  map.minFilter = LinearMipmapLinearFilter
  map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())

  const pos = new Float32Array(N * 3)
  const old = new Float32Array(N * 3)
  const uv = new Float32Array(N * 2)
  const index: number[] = []
  const cw = width / (COLS - 1)
  const ch = height / (ROWS - 1)
  const rest = LINKS.map(([a, b]) => {
    const dc = (b % COLS) - (a % COLS)
    const dr = Math.floor(b / COLS) - Math.floor(a / COLS)
    return Math.hypot(dc * cw, dr * ch)
  })
  const held = new Uint8Array(COLS)
  let hanging = COLS

  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++) {
      const i = r * COLS + c
      uv[i * 2] = c / (COLS - 1)
      uv[i * 2 + 1] = 1 - r / (ROWS - 1)
      if (r < ROWS - 1 && c < COLS - 1) index.push(i, i + COLS, i + 1, i + 1, i + COLS, i + COLS + 1)
    }
  const lay = (shift = 0) => {
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++) {
        const i = (r * COLS + c) * 3
        pos[i] = -width / 2 + c * cw
        pos[i + 1] = -r * ch + shift
        pos[i + 2] = 0
      }
    old.set(pos)
  }
  const hang = () => {
    held.fill(1)
    hanging = COLS
  }
  lay()
  hang()

  const geometry = new BufferGeometry()
  const points = new BufferAttribute(pos, 3)
  geometry.setAttribute('position', points)
  geometry.setAttribute('uv', new BufferAttribute(uv, 2))
  geometry.setIndex(index)
  const fade = { value: 1 }
  const feeding = { value: 0 }
  const sheet = new Mesh(
    geometry,
    new ShaderMaterial({ uniforms: { map: { value: map }, fade, feeding }, vertexShader: VERTEX, fragmentShader: PAPER, side: DoubleSide, transparent: true }),
  )
  const shadow = new Mesh(
    geometry,
    new ShaderMaterial({
      uniforms: { fade, feeding, size: { value: [width, height] } },
      vertexShader: SHADOW_VERTEX.replace('SIZE', `${width.toFixed(1)}, ${height.toFixed(1)}`),
      fragmentShader: SHADOW,
      side: DoubleSide,
      transparent: true,
      depthWrite: false,
      depthTest: false,
    }),
  )
  sheet.frustumCulled = shadow.frustumCulled = false
  shadow.renderOrder = -1
  scene.add(shadow, sheet)

  // What the hand is doing.
  let hand: { x: number; y: number; z: number; grip: [number, number, number, number][] } | null = null
  let breeze: { x: number; y: number } | null = null
  let script = 0 // seconds into tearing itself, or 0
  let mode: 'sheet' | 'falling' | 'feeding' = 'sheet'
  let clock = 0

  const simulate = () => {
    const free = hanging === 0
    for (let i = 0; i < N; i++) {
      const k = i * 3
      const row = Math.floor(i / COLS) / (ROWS - 1)
      const vx = (pos[k] - old[k]) * 0.976
      const vy = (pos[k + 1] - old[k + 1]) * 0.976
      const vz = (pos[k + 2] - old[k + 2]) * 0.95
      old[k] = pos[k]
      old[k + 1] = pos[k + 1]
      old[k + 2] = pos[k + 2]
      let fx = 0
      let fz = -60
      // Off a roll, the end always wants to curl back up.
      if (!free) fz += 430 * row * row * row
      else {
        fz = Math.sin(clock * 7 + pos[k] * 0.008) * 420
        fx = Math.sin(clock * 5) * 260
      }
      if (breeze && !hand) {
        const d = Math.hypot(pos[k] - breeze.x, pos[k + 1] - breeze.y)
        if (d < 130) fz += (1 - d / 130) * 2600 * row
      }
      pos[k] += vx + fx * STEP * STEP
      pos[k + 1] += vy - (free ? 1250 : 620) * STEP * STEP
      pos[k + 2] += vz + fz * STEP * STEP
    }

    let worst = -1
    let strain = 1
    for (let pass = 0; pass < PASSES; pass++) {
      if (hand)
        for (const [i, gx, gy, w] of hand.grip) {
          const k = i * 3
          pos[k] += (hand.x + gx - pos[k]) * w
          pos[k + 1] += (hand.y + gy - pos[k + 1]) * w
          pos[k + 2] += (hand.z - pos[k + 2]) * w * 0.5
        }
      for (let l = 0; l < LINKS.length; l++) {
        const [ia, ib, stiff] = LINKS[l]
        const a = ia * 3
        const b = ib * 3
        const dx = pos[b] - pos[a]
        const dy = pos[b + 1] - pos[a + 1]
        const dz = pos[b + 2] - pos[a + 2]
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1
        const m = ((d - rest[l]) / d) * 0.5 * stiff
        pos[a] += dx * m
        pos[a + 1] += dy * m
        pos[a + 2] += dz * m
        pos[b] -= dx * m
        pos[b + 1] -= dy * m
        pos[b + 2] -= dz * m
      }
      if (hanging)
        for (let c = 0; c < COLS; c++) {
          if (!held[c]) continue
          const k = c * 3
          const x = -width / 2 + c * cw
          if (pass === PASSES - 1) {
            const pull = Math.hypot(pos[k] - x, pos[k + 1], pos[k + 2])
            // Paper starts to tear at an edge, and keeps going where it began.
            const open = c === 0 || c === COLS - 1 || !held[c - 1] || !held[c + 1]
            const over = pull / (open ? 0.85 : 3.4)
            if (over > strain) {
              strain = over
              worst = c
            }
          }
          pos[k] = x
          pos[k + 1] = 0
          pos[k + 2] = 0
        }
    }
    for (let i = 0; i < N; i++) if (pos[i * 3 + 2] < 0) pos[i * 3 + 2] = 0
    if (worst >= 0 && (hand || script)) {
      held[worst] = 0
      hanging--
      if (hanging % 10 === 0) sound('tear')
    }
  }

  const grip = (x: number, y: number) => {
    const picks: [number, number, number, number][] = []
    for (let i = 0; i < N; i++) {
      const gx = pos[i * 3] - x
      const gy = pos[i * 3 + 1] - y
      const d = Math.hypot(gx, gy)
      if (d < 46) picks.push([i, gx, gy, 0.5 * (1 - d / 46) + 0.08])
    }
    return picks
  }

  let frame = 0
  let last = 0
  let owed = 0
  let quiet = 0
  let visible = false
  let dead = false

  const draw = () => {
    points.needsUpdate = true
    geometry.computeVertexNormals()
    renderer.render(scene, camera)
  }

  const loop = (now: number) => {
    frame = 0
    if (dead || !visible) return
    const dt = Math.min(0.034, (now - last) / 1000)
    last = now
    clock += dt

    if (mode === 'feeding') {
      // Out it comes in little jerks, a line at a time.
      const t = Math.min(1, clock / 1.1)
      const lines = 9
      const at = t * lines
      const p = (Math.floor(at) + Math.min(1, (at % 1) * 2.2)) / lines
      lay(height * (1 - Math.min(1, p)))
      if (t >= 1) {
        lay()
        hang()
        feeding.value = 0
        mode = 'sheet'
      }
      draw()
      frame = requestAnimationFrame(loop)
      return
    }

    if (script && hand) {
      // Hold a bottom corner and draw it down and across.
      script += dt
      const t = Math.min(1, script / 0.75)
      const e = t * t
      hand.x = width * (0.4 - 0.34 * e)
      hand.y = -height * (0.8 + 0.85 * e)
      hand.z = 70 * Math.sin(Math.min(1, t * 1.6) * 1.57)
      if (t >= 1 || !hanging) {
        script = 0
        hand = null
        if (!hanging) fall()
        else {
          held.fill(0)
          hanging = 0
          fall()
        }
      }
    }

    owed += dt
    let moved = 0
    while (owed >= STEP) {
      owed -= STEP
      simulate()
    }
    for (let i = 0; i < N * 3; i += 7) moved = Math.max(moved, Math.abs(pos[i] - old[i]))

    if (mode === 'falling') {
      fade.value = clamp(1.9 - clock * 1.5, 0, 1)
      if (clock > 1.7) {
        mode = 'feeding'
        clock = 0
        fade.value = 1
        feeding.value = 1
        lay(height)
      }
    }
    draw()
    quiet = moved < 0.012 && !hand && mode === 'sheet' ? quiet + 1 : 0
    if (quiet < 20) frame = requestAnimationFrame(loop)
  }
  const wake = () => {
    quiet = 0
    if (frame || dead || !visible) return
    last = performance.now()
    frame = requestAnimationFrame(loop)
  }
  const fall = () => {
    mode = 'falling'
    clock = 0
    wake()
  }

  /** Page coordinates to the sheet's own. */
  const here = (x: number, y: number) => {
    const r = target.getBoundingClientRect()
    return [x - r.left - r.width / 2, r.top - y] as const
  }

  // The canvas is larger than the stub, so the camera is set off to match.
  const box = canvas.getBoundingClientRect()
  const home = target.getBoundingClientRect()
  renderer.setSize(box.width, box.height, false)
  camera.aspect = box.width / box.height
  camera.fov = (2 * Math.atan(box.height / 2 / EYE) * 180) / Math.PI
  camera.position.set(box.left + box.width / 2 - home.left - home.width / 2, home.top - box.top - box.height / 2, EYE)
  camera.updateProjectionMatrix()

  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (visible) wake()
  })
  io.observe(target)

  // Let the curl settle before anyone sees it.
  for (let i = 0; i < 260; i++) simulate()
  await renderer.compileAsync(scene, camera)
  draw()

  return {
    grab: (x, y) => {
      if (mode !== 'sheet' || script) return
      const [px, py] = here(x, y)
      hand = { x: px, y: py, z: 34, grip: grip(px, py) }
      wake()
    },
    move: (x, y) => {
      if (!hand || script) return
      const [px, py] = here(x, y)
      hand.x = px
      hand.y = py
      hand.z = 34 + Math.min(60, Math.abs(py) * 0.1)
      wake()
    },
    drop: () => {
      if (!hand || script) return false
      hand = null
      wake()
      if (hanging) return false
      fall()
      return true
    },
    hover: (x, y = 0) => {
      if (x === null) breeze = null
      else {
        const [px, py] = here(x, y)
        breeze = { x: px, y: py }
      }
      if (mode === 'sheet') wake()
    },
    pull: () => {
      if (mode !== 'sheet' || script) return
      const x = width * 0.4
      const y = -height * 0.8
      hand = { x, y, z: 0, grip: grip(x, y) }
      script = 0.001
      wake()
    },
    dispose: () => {
      dead = true
      cancelAnimationFrame(frame)
      io.disconnect()
      geometry.dispose()
      map.dispose()
      ;(sheet.material as ShaderMaterial).dispose()
      ;(shadow.material as ShaderMaterial).dispose()
      renderer.dispose()
    },
  }
}
