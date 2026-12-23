import {
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  NeutralToneMapping,
  type Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Raycaster,
  Scene,
  ShadowMaterial,
  SRGBColorSpace,
  Texture,
  Vector2,
  type Vector3,
  WebGLRenderer,
  type Material,
  VSMShadowMap,
} from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { prefersStill } from '@/lib/motion'
import { Spring, clamp, lerp, ramp } from '@/lib/spring'

export interface StageOptions {
  fov?: number
  distance?: number
  /** Where shadows land: a tabletop, or a wall the object hangs on. */
  surface: 'floor' | 'wall'
  /** Floor height, or wall depth. */
  surfaceAt: number
  shadow?: number
  /** Resting pitch and yaw of whatever is on the stage. */
  rest?: [number, number]
  /** How far a drag may tip the object forwards or back. */
  pitchRange?: number
  /** Lets the pointer lean the object slightly when nothing is held. */
  lean?: number
  /** Settle on the nearest multiple of this yaw after a drag (a card has two sides). */
  snap?: number
  /** Dragging moves the camera around a set standing on the floor, instead of tipping the object. */
  orbit?: boolean
  /** Height the camera looks at. */
  aimAt?: number
  /** Half the width of the floor that shadows are worked out for. */
  reach?: number
}

export interface Box {
  x: number
  y: number
  w: number
  h: number
}

export interface StageHandlers {
  tick?: (dt: number) => boolean
  /** Return true to take over the drag; otherwise a drag turns the object. */
  grab?: (ray: Raycaster) => boolean
  move?: (ray: Raycaster) => void
  drop?: () => void
  tap?: (ray: Raycaster) => void
  /** Return true when the pointer is over something that can be picked up. */
  hover?: (ray: Raycaster) => boolean
  resize?: (width: number, height: number) => void
  /** The canvas has just scrolled into view. */
  seen?: () => void
}

/**
 * One transparent canvas with a lit scene in it.
 *
 * It draws only when something has changed. A still object costs nothing, and
 * the loop stops completely when the canvas scrolls away or the tab is hidden,
 * which is what keeps scrolling smooth with three of these on one page.
 */
export class Stage {
  readonly scene = new Scene()
  readonly camera: PerspectiveCamera
  /** Turned by dragging. Put the object in here. */
  readonly pivot = new Group()
  readonly renderer: WebGLRenderer
  readonly still = prefersStill()
  handlers: StageHandlers = {}
  onLost?: () => void

  readonly yaw: Spring
  readonly pitch: Spring
  private spin = 0
  private rest: [number, number]
  private pitchRange: number
  private lean: number
  private snap: number
  private leanX = new Spring(0, 40, 12)
  private leanY = new Spring(0, 40, 12)

  /** The part of the canvas the object is framed in. The whole canvas when unset. */
  focus?: HTMLElement
  /** How far the camera stands from what it looks at. */
  distance: number
  /** True once this machine has shown it cannot keep up. */
  strained = false
  private orbit: boolean
  private aimAt: number
  private frameFrom: Box | null = null
  private glide = 1
  private canvas: HTMLCanvasElement
  private ray = new Raycaster()
  private point = new Vector2()
  private frame = 0
  private last = 0
  private visible = false
  private dirty = true
  private dead = false
  private slow = 0
  private dpr = Math.min(window.devicePixelRatio || 1, 2)
  private held: { id: number; x: number; y: number; moved: number; at: number; taken: boolean } | null = null
  private cleanups: (() => void)[] = []
  private pending: Promise<unknown>[] = []
  private sizes = new ResizeObserver(() => this.resize())

  constructor(canvas: HTMLCanvasElement, options: StageOptions) {
    const { fov = 26, distance = 7, surface, surfaceAt, shadow = 0.28, rest = [0, 0], pitchRange = 0.7, lean = 0.06, snap = 0, orbit = false, aimAt = 0, reach = 3.4 } = options
    this.canvas = canvas
    this.rest = rest
    this.pitchRange = pitchRange
    this.lean = this.still ? 0 : lean
    this.snap = snap
    this.orbit = orbit
    this.aimAt = aimAt
    this.distance = distance
    this.pitch = new Spring(rest[0], 70, 15)
    this.yaw = new Spring(rest[1], 70, 15)

    // On machines without real GPU support the static version is the better
    // experience, so let context creation fail there and keep the fallback.
    this.renderer = new WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
      failIfMajorPerformanceCaveat: true,
    })
    // Checking for errors makes the page wait on every shader.
    this.renderer.debug.checkShaderErrors = import.meta.env.DEV
    this.renderer.outputColorSpace = SRGBColorSpace
    this.renderer.toneMapping = NeutralToneMapping
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = VSMShadowMap
    this.renderer.setClearColor(new Color(0, 0, 0), 0)

    this.camera = new PerspectiveCamera(fov, 1, 0.1, 60)
    this.camera.position.set(0, 0, distance)

    const pmrem = new PMREMGenerator(this.renderer)
    const room = new RoomEnvironment()
    const env = pmrem.fromScene(room, 0.03)
    this.scene.environment = env.texture
    this.scene.environmentIntensity = 0.5
    room.dispose()
    pmrem.dispose()
    this.cleanups.push(() => env.dispose())

    const key = new DirectionalLight(0xfff4e6, 1.9)
    if (surface === 'floor') key.position.set(-0.9, 6.2, 2.9)
    else key.position.set(-2.4, 3.6, 6)
    key.castShadow = true
    // Phones have several of these on one page and little memory to spare.
    const small = window.matchMedia('(pointer: coarse)').matches
    key.shadow.mapSize.setScalar((reach > 4 ? 2048 : 1024) / (small ? 2 : 1))
    key.shadow.radius = small ? 5 : 9
    key.shadow.blurSamples = 16
    key.shadow.bias = -0.0004
    key.shadow.normalBias = 0.02
    const cam = key.shadow.camera
    cam.left = cam.bottom = -reach
    cam.right = cam.top = reach
    cam.near = 0.5
    cam.far = 16
    this.scene.add(key, new HemisphereLight(0xffffff, 0x77737f, 0.25), this.pivot)

    const catcher = new Mesh(new PlaneGeometry(40, 40), new ShadowMaterial({ opacity: shadow, color: 0x17131a }))
    catcher.receiveShadow = true
    if (surface === 'floor') {
      catcher.rotation.x = -Math.PI / 2
      catcher.position.y = surfaceAt
    } else catcher.position.z = surfaceAt
    this.scene.add(catcher)

    this.listen()
  }

  /** Loads an image as a colour texture and redraws when it lands. */
  texture(url: string): Texture {
    const texture = new Texture()
    const image = new Image()
    image.src = url
    // Decoded off the main thread first, so handing it to the GPU is quick.
    this.pending.push(
      image.decode().then(
        () => {
          texture.image = image
          texture.needsUpdate = true
          this.invalidate()
        },
        () => {},
      ),
    )
    texture.colorSpace = SRGBColorSpace
    texture.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy())
    return texture
  }

  wait(promise: Promise<unknown>) {
    this.pending.push(promise)
  }

  /** Loads and compiles everything an object needs, without holding up the page. */
  async warm(object: Object3D) {
    await Promise.all(this.pending)
    if (this.dead) return
    object.traverse((node) => {
      const { material } = node as Mesh
      if (!material || Array.isArray(material)) return
      for (const value of Object.values(material)) if (value instanceof Texture && value.image) this.renderer.initTexture(value)
    })
    await this.renderer.compileAsync(object, this.camera, this.scene)
  }

  /** Resolves once every texture asked for so far has loaded and been drawn. */
  async ready() {
    await this.warm(this.scene)
    this.pending = []
    if (this.dead) return
    this.resize()
    this.apply()
    this.camera.updateMatrixWorld()
    this.renderer.render(this.scene, this.camera)
  }

  /** Aim for a new resting angle, unwinding by the shortest way round. */
  face(pitch: number, yaw: number) {
    this.spin = 0
    this.rest = [pitch, yaw]
    const turn = Math.PI * 2
    this.yaw.value -= Math.round((this.yaw.value - yaw) / turn) * turn
    this.pitch.target = pitch
    this.yaw.target = yaw
    if (this.still) {
      this.pitch.set(pitch)
      this.yaw.set(yaw)
    }
    this.invalidate()
  }

  nudge(pitch: number, yaw: number) {
    this.pitch.target = clamp(this.pitch.target + pitch, this.rest[0] - this.pitchRange, this.rest[0] + this.pitchRange)
    this.yaw.target += yaw
    this.invalidate()
  }

  invalidate() {
    this.dirty = true
    if (!this.frame && this.visible && !this.dead) {
      this.last = performance.now()
      this.frame = requestAnimationFrame(this.loop)
    }
  }

  private apply() {
    if (this.orbit) {
      const pitch = clamp(this.pitch.value + this.leanX.value, 0.03, 1.35)
      this.pivot.rotation.set(0, this.yaw.value + this.leanY.value, 0)
      this.camera.position.set(0, this.aimAt + Math.sin(pitch) * this.distance, Math.cos(pitch) * this.distance)
      this.camera.lookAt(0, this.aimAt, 0)
      return
    }
    this.pivot.rotation.set(this.pitch.value + this.leanX.value, this.yaw.value + this.leanY.value, 0)
  }

  private loop = (now: number) => {
    this.frame = 0
    if (this.dead) return
    const elapsed = now - this.last
    const dt = clamp(elapsed / 1000, 0.001, 0.05)
    this.last = now

    let moving = this.dirty
    this.dirty = false
    if (!this.held && Math.abs(this.spin) > 0.02) {
      this.yaw.target += this.spin * dt
      this.spin *= Math.exp(-2.6 * dt)
      moving = true
    }
    for (const s of [this.yaw, this.pitch, this.leanX, this.leanY]) if (s.step(dt)) moving = true
    if (this.handlers.tick?.(dt)) moving = true
    if (this.glide < 1) {
      this.glide = Math.min(1, this.glide + dt / 0.85)
      this.frameView()
      moving = true
    }

    this.apply()
    this.renderer.render(this.scene, this.camera)

    // Trade resolution for speed on machines that cannot keep up.
    this.slow = elapsed > 26 && elapsed < 200 ? this.slow + 1 : Math.max(0, this.slow - 0.5)
    if (this.slow > 24 && this.dpr > 1) {
      this.dpr = Math.max(1, this.dpr - 0.5)
      this.strained = true
      this.slow = 0
      this.resize()
    }

    if (moving && this.visible) this.frame = requestAnimationFrame(this.loop)
  }

  private resize = () => {
    const w = this.canvas.clientWidth
    const h = this.canvas.clientHeight
    if (!w || !h) return
    // Past this many pixels, more sharpness is not worth the heat.
    this.renderer.setPixelRatio(Math.min(this.dpr, Math.sqrt((this.focus ? 3.4e6 : 2.4e6) / (w * h))))
    this.renderer.setSize(w, h, false)
    this.frameView()
    this.invalidate()
  }

  /** Where the focus box sits inside the canvas, in pixels. */
  private box(): Box {
    const c = this.canvas.getBoundingClientRect()
    if (!this.focus) return { x: 0, y: 0, w: this.canvas.clientWidth, h: this.canvas.clientHeight }
    const f = this.focus.getBoundingClientRect()
    return { x: f.left - c.left, y: f.top - c.top, w: f.width, h: f.height }
  }

  private frameView() {
    const to = this.box()
    if (!to.w || !to.h) return
    const from = this.frameFrom
    const k = from ? ramp(this.glide, 0, 1) : 1
    const at = from ? { x: lerp(from.x, to.x, k), y: lerp(from.y, to.y, k), w: lerp(from.w, to.w, k), h: lerp(from.h, to.h, k) } : to
    this.camera.aspect = at.w / at.h
    this.handlers.resize?.(at.w, at.h)
    if (this.focus) this.camera.setViewOffset(at.w, at.h, -at.x, -at.y, this.canvas.clientWidth, this.canvas.clientHeight)
    else this.camera.updateProjectionMatrix()
    if (k === 1) this.frameFrom = null
  }

  /** The focus box in viewport pixels, for handing over to `settleFrom`. */
  onScreen(): Box {
    const c = this.canvas.getBoundingClientRect()
    const b = this.box()
    return { ...b, x: b.x + c.left, y: b.y + c.top }
  }

  /** Slides the framing from where it was on the last page to where it belongs on this one. */
  settleFrom(old: Box) {
    if (this.still) return
    const c = this.canvas.getBoundingClientRect()
    this.frameFrom = { ...old, x: old.x - c.left, y: old.y - c.top }
    this.glide = 0
    this.frameView()
    this.invalidate()
  }

  /** Call after the canvas or its focus box has moved to another place in the page. */
  moved(focus: HTMLElement) {
    if (this.focus) this.sizes.unobserve(this.focus)
    this.focus = focus
    this.sizes.observe(focus)
    this.resize()
  }

  private aim(e: PointerEvent) {
    const r = this.canvas.getBoundingClientRect()
    this.point.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
    this.scene.updateMatrixWorld()
    this.ray.setFromCamera(this.point, this.camera)
    return this.ray
  }

  /** A ray from the camera through a point in the world. */
  rayTo(point: Vector3) {
    this.scene.updateMatrixWorld()
    this.ray.set(this.camera.position, point.clone().sub(this.camera.position).normalize())
    return this.ray
  }

  private listen() {
    const c = this.canvas
    const on = <K extends keyof HTMLElementEventMap>(type: K, fn: (e: HTMLElementEventMap[K]) => void) => {
      c.addEventListener(type, fn)
      this.cleanups.push(() => c.removeEventListener(type, fn))
    }

    on('pointerdown', (e) => {
      if (e.button !== 0 || this.held) return
      const taken = this.handlers.grab?.(this.aim(e)) ?? false
      this.held = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0, at: performance.now(), taken }
      this.spin = 0
      c.setPointerCapture(e.pointerId)
      c.dataset.held = 'true'
      this.invalidate()
    })
    on('pointermove', (e) => {
      const held = this.held
      if (!held) {
        if (e.pointerType !== 'mouse') return
        const ray = this.aim(e)
        this.leanX.target = -this.point.y * this.lean
        this.leanY.target = this.point.x * this.lean
        if (this.handlers.hover) c.dataset.over = this.handlers.hover(ray) ? 'item' : 'object'
        this.invalidate()
        return
      }
      if (held.id !== e.pointerId) return
      const dx = e.clientX - held.x
      const dy = e.clientY - held.y
      held.moved += Math.abs(dx) + Math.abs(dy)
      held.x = e.clientX
      held.y = e.clientY
      if (held.taken) this.handlers.move?.(this.aim(e))
      else if (held.moved > 4) {
        const now = performance.now()
        const gap = Math.max(8, now - held.at)
        held.at = now
        this.yaw.target += dx * 0.0085
        this.spin = this.spin * 0.6 + ((dx * 0.0085) / gap) * 1000 * 0.4
        this.pitch.target = clamp(
          this.pitch.target + dy * 0.006,
          this.rest[0] - this.pitchRange,
          this.rest[0] + this.pitchRange,
        )
      }
      this.invalidate()
    })
    const release = (e: PointerEvent) => {
      const held = this.held
      if (!held || held.id !== e.pointerId) return
      this.held = null
      c.dataset.held = 'false'
      // A pause before letting go means "leave it there", not "throw it".
      if (performance.now() - held.at > 90 || this.still) this.spin = 0
      this.spin = clamp(this.spin, -7, 7)
      if (held.taken) this.handlers.drop?.()
      else if (this.snap && held.moved > 6) {
        const turns = Math.round((this.yaw.target + this.spin * 0.22 - this.rest[1]) / this.snap)
        this.yaw.target = turns * this.snap + this.rest[1]
        this.spin = 0
      }
      if (held.moved <= 6 && e.type === 'pointerup') this.handlers.tap?.(this.aim(e))
      this.pitch.target = this.rest[0] + (this.pitch.target - this.rest[0]) * 0.5
      this.invalidate()
    }
    on('pointerup', release)
    on('pointercancel', release)
    on('pointerleave', () => {
      this.leanX.target = this.leanY.target = 0
      this.invalidate()
    })
    const lost = (e: Event) => {
      e.preventDefault()
      this.onLost?.()
    }
    c.addEventListener('webglcontextlost', lost)
    this.cleanups.push(() => c.removeEventListener('webglcontextlost', lost))

    this.sizes.observe(c)
    const io = new IntersectionObserver(([entry]) => {
      this.visible = entry.isIntersecting
      if (this.visible) {
        this.handlers.seen?.()
        this.invalidate()
      }
      else if (this.frame) {
        cancelAnimationFrame(this.frame)
        this.frame = 0
      }
    })
    io.observe(c)
    this.cleanups.push(() => this.sizes.disconnect(), () => io.disconnect())
  }

  dispose() {
    this.dead = true
    cancelAnimationFrame(this.frame)
    this.cleanups.forEach((fn) => fn())
    disposeTree(this.scene)
    this.renderer.dispose()
  }
}

/** Frees the GPU memory held by everything under `root`. */
export function disposeTree(root: Object3D) {
  root.traverse((node) => {
    const mesh = node as Mesh
    if (!mesh.isMesh) return
    mesh.geometry.dispose()
    const list: Material[] = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
    for (const material of list) {
      for (const value of Object.values(material)) if (value instanceof Texture) value.dispose()
      material.dispose()
    }
  })
}
