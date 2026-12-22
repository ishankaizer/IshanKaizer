import { MeshPhysicalMaterial, PlaneGeometry, CanvasTexture, SRGBColorSpace, type Texture } from 'three'
import { mesh, paperGrain } from './make'
import { Spring, clamp } from './spring'
import { Stage } from './stage'

const W = 3.5
const H = (W * 452) / 698
const CW = 1396
const CH = 904

export interface Note {
  message: string
  from: string
  stamp: string
}

export interface Postcard {
  /** Which side the visitor should be looking at. */
  show: (side: 'photo' | 'letter' | 'reply') => void
  flip: () => void
  write: (note: Note) => void
  /** Posts the card: it leaves, then a fresh one comes back. */
  send: () => void
  dispose: () => void
}

const HAND = '"Patrick Hand", "Comic Sans MS", sans-serif'

function wrap(c: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = []
  for (const para of text.split('\n')) {
    let line = ''
    for (const word of para.split(' ')) {
      let rest = word
      // Break anything longer than a whole line, such as a pasted link.
      while (c.measureText(rest).width > width) {
        let n = rest.length
        while (n > 1 && c.measureText(rest.slice(0, n)).width > width) n--
        if (line) lines.push(line)
        line = ''
        lines.push(rest.slice(0, n))
        rest = rest.slice(n)
      }
      const next = line ? `${line} ${rest}` : rest
      if (c.measureText(next).width > width && line) {
        lines.push(line)
        line = rest
      } else line = next
    }
    lines.push(line)
  }
  return lines
}

function drawReply(c: CanvasRenderingContext2D, note: Note, stamp: HTMLImageElement | undefined) {
  c.fillStyle = '#e9dcbf'
  c.fillRect(0, 0, CW, CH)
  c.fillStyle = 'rgba(120, 92, 48, 0.05)'
  for (let i = 0; i < 90; i++) c.fillRect((i * 397) % CW, (i * 211) % CH, 30 + ((i * 71) % 190), 2)

  const ink = '#2f3b6b'
  c.fillStyle = ink
  c.textBaseline = 'alphabetic'
  c.font = '700 52px "Anek Latin Variable", sans-serif'
  c.fillText('Post card', 806, 118)
  c.fillRect(752, 84, 4, CH - 168)

  c.font = `56px ${HAND}`
  c.fillText('Ishan Kaizer', 816, 506)
  c.fillText('Bengaluru', 816, 612)
  c.fillText('India', 816, 718)
  c.fillStyle = 'rgba(47, 59, 107, 0.55)'
  for (const y of [526, 632, 738]) c.fillRect(806, y, 510, 3)

  // Stamp, with perforations bitten out of its edge.
  const sx = 1102
  const sy = 74
  const sw = 214
  const sh = 256
  c.fillStyle = '#fbf8f0'
  c.fillRect(sx, sy, sw, sh)
  c.fillStyle = '#e9dcbf'
  for (let i = 0; i <= 10; i++)
    for (const [x, y] of [[sx + (sw * i) / 10, sy], [sx + (sw * i) / 10, sy + sh]]) {
      c.beginPath()
      c.arc(x, y, 7, 0, 7)
      c.fill()
    }
  for (let i = 0; i <= 12; i++)
    for (const [x, y] of [[sx, sy + (sh * i) / 12], [sx + sw, sy + (sh * i) / 12]]) {
      c.beginPath()
      c.arc(x, y, 7, 0, 7)
      c.fill()
    }
  c.fillStyle = '#8fb6d9'
  c.fillRect(sx + 20, sy + 20, sw - 40, sh - 40)
  if (stamp?.naturalWidth) {
    const k = Math.min((sw - 56) / stamp.naturalWidth, (sh - 60) / stamp.naturalHeight)
    const w = stamp.naturalWidth * k
    const h = stamp.naturalHeight * k
    c.drawImage(stamp, sx + (sw - w) / 2, sy + (sh - h) / 2, w, h)
  }

  // The message shrinks to fit rather than running off the card.
  const message = note.message || 'Your message shows up here as you type.'
  c.fillStyle = note.message ? '#a3283c' : 'rgba(47, 59, 107, 0.42)'
  const room = note.from ? 640 : 730
  let size = 74
  let lines: string[] = []
  do {
    size -= 4
    c.font = `${size}px ${HAND}`
    lines = wrap(c, message, 620)
  } while (size > 22 && lines.length * size * 1.16 > room)
  const fit = Math.floor(room / (size * 1.16))
  lines.slice(0, fit).forEach((l, i) => c.fillText(l, 84, 92 + size + i * size * 1.16, 640))
  if (note.from) {
    c.font = `54px ${HAND}`
    c.fillText(`from ${note.from}`, 84, CH - 84, 640)
  }
}

/** His scanned postcard, with a blank side that fills in as you write to him. */
export async function createPostcard(canvas: HTMLCanvasElement, { onLost }: { onLost: () => void }): Promise<Postcard> {
  const stage = new Stage(canvas, {
    fov: 24,
    distance: 6.4,
    surface: 'wall',
    surfaceAt: -0.55,
    shadow: 0.32,
    rest: [0.03, -0.1],
    snap: Math.PI,
    lean: 0.16,
    pitchRange: 0.6,
  })
  stage.onLost = onLost
  const card = stage.pivot
  const grain = paperGrain(3)

  const leaf = (facing: 1 | -1) => {
    const g = new PlaneGeometry(W, H, 36, 1)
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) / (W / 2)
      p.setZ(i, facing * (x * x * 0.07 - 0.03) + 0.005)
    }
    g.computeVertexNormals()
    if (facing < 0) g.rotateY(Math.PI)
    return g
  }
  const print = (map: Texture) => new MeshPhysicalMaterial({ map, roughness: 0.74, normalMap: grain, alphaTest: 0.5, clearcoat: 0.1 })
  const photo = mesh(leaf(1), print(stage.texture('/contact/postcard-front.webp')))
  const letterMap = stage.texture('/contact/postcard-back.webp')
  const rearMaterial = print(letterMap)
  const rear = mesh(leaf(-1), rearMaterial)
  photo.receiveShadow = rear.receiveShadow = false
  card.add(photo, rear)

  const sheet = document.createElement('canvas')
  sheet.width = CW
  sheet.height = CH
  const c = sheet.getContext('2d')!
  const replyMap = new CanvasTexture(sheet)
  replyMap.colorSpace = SRGBColorSpace
  replyMap.anisotropy = 8
  await Promise.allSettled([document.fonts.load(`40px "Patrick Hand"`), document.fonts.load('700 40px "Anek Latin Variable"')])

  let note: Note = { message: '', from: '', stamp: '' }
  const stamps = new Map<string, HTMLImageElement>()
  const redraw = () => {
    drawReply(c, note, stamps.get(note.stamp))
    replyMap.needsUpdate = true
    stage.invalidate()
  }

  // Start on the handwritten side: it is the one with something to say.
  let side: 'photo' | 'letter' | 'reply' = 'letter'
  stage.yaw.set(Math.PI + stage.yaw.value)
  const leaving = new Spring(0, 30, 9)
  const dip = new Spring(0, 90, 12)

  const facingPhoto = () => Math.cos(stage.yaw.target) > 0
  const show = (next: typeof side) => {
    const photoNext = next === 'photo'
    if (next === side && facingPhoto() === photoNext) return
    // Going between the two backs takes a full turn, so the swap is unseen.
    stage.yaw.target += facingPhoto() !== photoNext ? Math.PI : Math.PI * 2
    side = next
    if (stage.still) stage.yaw.set(stage.yaw.target)
    stage.invalidate()
  }

  stage.handlers = {
    tap: () => {
      stage.yaw.target += Math.PI
      stage.invalidate()
    },
    tick: (dt) => {
      const wanted = side === 'reply' ? replyMap : side === 'letter' ? letterMap : rearMaterial.map
      if (rearMaterial.map !== wanted && (Math.cos(stage.yaw.value) > 0 || stage.still)) rearMaterial.map = wanted
      let moving = leaving.step(dt)
      if (dip.step(dt)) moving = true
      if (leaving.target === 1 && leaving.value > 0.97) {
        leaving.set(-1)
        leaving.target = 0
        stage.yaw.value = stage.yaw.target - Math.PI * 1.5
        side = 'letter'
        rearMaterial.map = letterMap
        moving = true
      }
      const k = leaving.value
      card.position.set(k * 5.5, k > 0 ? k * k * 2.6 : k * 3.4, Math.abs(k) * 0.6 + dip.value * 0.05)
      return moving || rearMaterial.map !== wanted
    },
    resize: (w, h) => {
      stage.camera.position.z = 6.4 * Math.max(1, 1.5 / clamp(w / h, 0.4, 3))
    },
  }

  redraw()
  await stage.ready()

  return {
    show,
    flip: () => {
      stage.yaw.target += Math.PI
      stage.invalidate()
    },
    write: (next) => {
      note = next
      if (next.stamp && !stamps.has(next.stamp)) {
        const image = new Image()
        image.src = next.stamp
        stamps.set(next.stamp, image)
        image.decode().then(redraw, () => {})
      }
      redraw()
    },
    send: () => {
      if (stage.still) return
      leaving.target = 1
      stage.invalidate()
    },
    dispose: () => {
      replyMap.dispose()
      stage.dispose()
    },
  }
}
