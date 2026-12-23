/** Where the dog runs through each section, as fractions of its width and height. */
interface Leg {
  id: string
  /** The quilt this stretch is cut from, in public/print. */
  skin: string
  wide: [number, number][]
  narrow: [number, number][]
  /**
   * It crosses from side to side here, behind whatever is marked
   * `data-dog="cross"` in the section, at this many tenths of the way down it.
   */
  cross?: number
  /** Where it crosses into the next section. */
  exit: { wide: number; narrow: number }
}

/**
 * It keeps to the margins and only crosses the page behind things that are
 * solid (the records, the receipt, the cards), so it never runs under words.
 */
export const route: Leg[] = [
  { id: 'about', skin: 'rays', wide: [], narrow: [], exit: { wide: 0.94, narrow: 1.04 } },
  {
    id: 'music',
    skin: 'pinwheel',
    wide: [[0.965, 0.3]],
    narrow: [[1.04, 0.4]],
    cross: 5,
    exit: { wide: 0.06, narrow: -0.04 },
  },
  {
    id: 'experience',
    skin: 'spider',
    wide: [[0.075, 0.25]],
    narrow: [[-0.04, 0.2]],
    cross: 5,
    exit: { wide: 0.93, narrow: 1.04 },
  },
  {
    id: 'apart',
    skin: 'indigo',
    wide: [],
    narrow: [],
    cross: 5,
    exit: { wide: 0.06, narrow: -0.04 },
  },
  {
    id: 'skills',
    skin: 'stars',
    wide: [[0.028, 0.2]],
    narrow: [[-0.04, 0.14]],
    cross: 5,
    exit: { wide: 0.95, narrow: 1.04 },
  },
  { id: 'likes', skin: 'sunburst', wide: [], narrow: [], exit: { wide: 0.88, narrow: 0.9 } },
  { id: 'contact', skin: 'olive', wide: [[0.94, 0.66]], narrow: [[1.0, 0.8]], exit: { wide: 0, narrow: 0 } },
]

export interface Point {
  x: number
  y: number
  /** Which way it is heading, when that is not up to its neighbours. */
  dx?: number
  dy?: number
}

export interface Stretch {
  skin: string
  top: number
  height: number
  d: string
}

/** The box, measured from the dog's own layer. */
function box(el: Element, origin: DOMRect) {
  const r = el.getBoundingClientRect()
  return { left: r.left - origin.left, top: r.top - origin.top, width: r.width, height: r.height }
}

/** Threads one smooth line through every section on the page, cut at the seams. */
export function measure(layer: HTMLElement): Stretch[] {
  const origin = layer.getBoundingClientRect()
  const wide = origin.width >= 1024
  // How close to the middle he may come before he is under the text column.
  const gutter = Math.max(0, (origin.width - 1180) / 2) + (wide ? 48 : origin.width >= 640 ? 32 : 20)
  const edge = gutter - girthFor(origin.width) / 2 - 10
  const across = (at: number) => {
    const x = at * origin.width
    return at < 0.3 ? Math.min(x, edge) : at > 0.7 ? Math.max(x, origin.width - edge) : x
  }
  const legs = route.flatMap((leg) => {
    const el = document.getElementById(leg.id)
    return el ? [{ leg, el, at: box(el, origin) }] : []
  })
  const runs: { skin: string; top: number; height: number; points: Point[] }[] = []
  let enter: Point | null = null
  for (const { leg, el, at } of legs) {
    const points: Point[] = []
    const perch = leg.id === 'about' && document.querySelector('[data-dog="rump"]')
    if (perch) {
      const p = box(perch, origin)
      const x = p.left + p.width
      const y = p.top + p.height / 2
      const out = across(leg.exit[wide ? 'wide' : 'narrow'])
      points.push({ x: x - 2, y, dx: (out - x) * 1.5, dy: 0 })
    } else // On a project page there is only the footer, so he walks in from the side.
    points.push(enter ?? { x: origin.width * 1.2, y: at.top + at.height * 0.42, dx: -origin.width * 0.5, dy: 200 })
    for (const [x, y] of wide ? leg.wide : leg.narrow) points.push({ x: across(x), y: at.top + y * at.height })
    const solid = leg.cross !== undefined && el.querySelector('[data-dog="cross"]')
    if (solid) {
      const c = box(solid, origin)
      const back = leg.exit.wide < 0.5 ? -1 : 1
      points.push({ x: origin.width / 2, y: c.top + (c.height * leg.cross!) / 10, dx: back * origin.width * 0.9, dy: Math.min(260, c.height * 0.5) })
    }
    const neck = leg.id === 'contact' && document.querySelector('[data-dog="chest"]')
    if (neck) {
      const c = box(neck, origin)
      points.push({ x: c.left + c.width / 2, y: c.top + c.height / 2, dx: -c.width * 2.2, dy: 0 })
    } else {
      enter = { x: across(leg.exit[wide ? 'wide' : 'narrow']), y: at.top + at.height, dx: 0, dy: Math.min(420, at.height * 0.4) }
      points.push(enter)
    }
    if (points.length > 1) runs.push({ skin: leg.skin, top: at.top, height: at.height, points })
  }

  return runs.map(({ skin, top, height, points }) => {
    const heading = points.map((p, i) => {
      const a = points[Math.max(0, i - 1)]
      const b = points[Math.min(points.length - 1, i + 1)]
      return { x: p.dx ?? (b.x - a.x) / 2, y: p.dy ?? (b.y - a.y) / 2 }
    })
    let d = ''
    const n = (v: number) => v.toFixed(1)
    points.forEach((p, i) => {
      if (!i) return void (d = `M${n(p.x)} ${n(p.y - top)}`)
      const a = points[i - 1]
      d += `C${n(a.x + heading[i - 1].x / 3)} ${n(a.y - top + heading[i - 1].y / 3)} ${n(p.x - heading[i].x / 3)} ${n(p.y - top - heading[i].y / 3)} ${n(p.x)} ${n(p.y - top)}`
    })
    return { skin, top, height, d }
  })
}

/** How fat he is, by page width. The rump and the head are drawn to match. */
export const girthFor = (width: number) => Math.round(Math.min(156, Math.max(62, width * 0.108)))
