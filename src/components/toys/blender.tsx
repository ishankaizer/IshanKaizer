import { useEffect, useRef, useState } from 'react'

type Vec = [number, number, number]

/** A cube cut into an n by n grid on every face, as quads. */
function cube(n: number) {
  const quads: Vec[][] = []
  const axes: [number, number, number, number][] = [[0, 1, 2, 1], [0, 1, 2, -1], [1, 2, 0, 1], [1, 2, 0, -1], [2, 0, 1, 1], [2, 0, 1, -1]]
  for (const [u, v, w, side] of axes)
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++)
        quads.push(
          [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => {
            const p: Vec = [0, 0, 0]
            p[u] = (a / n) * 2 - 1
            p[v] = ((b / n) * 2 - 1) * side
            p[w] = side
            return p
          }),
        )
  return quads
}

/** The default cube. Turn it, and sand it down into a ball. */
export function BlenderToy() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [round, setRound] = useState(0)
  const spin = useRef({ x: 0.5, y: 0.7 })
  const draw = useRef(() => {})

  useEffect(() => {
    const el = canvas.current
    if (!el) return
    const n = [1, 2, 3, 4, 6, 8][round]
    const melt = round / 5
    const quads = cube(n)
    draw.current = () => {
      const k = Math.min(2, window.devicePixelRatio || 1)
      const w = (el.width = el.clientWidth * k)
      const h = (el.height = el.clientHeight * k)
      const c = el.getContext('2d')!
      const r = Math.min(w, h) * 0.27
      const { x: ax, y: ay } = spin.current
      const turn = ([x, y, z]: Vec): Vec => {
        const x1 = x * Math.cos(ay) + z * Math.sin(ay)
        const z1 = z * Math.cos(ay) - x * Math.sin(ay)
        return [x1, y * Math.cos(ax) - z1 * Math.sin(ax), y * Math.sin(ax) + z1 * Math.cos(ax)]
      }
      const put = ([x, y, z]: Vec) => {
        const p = 5.2 / (5.2 - z)
        return [w / 2 + x * r * p, h * 0.46 - y * r * p]
      }
      // The floor grid everybody knows.
      c.lineWidth = k
      for (let i = -5; i <= 5; i++)
        for (const [a, b] of [[[i, -1.5, -5], [i, -1.5, 5]], [[-5, -1.5, i], [5, -1.5, i]]] as [Vec, Vec][]) {
          const ends = [turn(a), turn(b)]
          if (ends.some((e) => e[2] > 4.6)) continue
          const [p, q] = ends.map(put)
          c.strokeStyle = i ? '#5b5b5b' : a[0] === 0 ? '#7fa33a' : '#a84848'
          c.beginPath()
          c.moveTo(p[0], p[1])
          c.lineTo(q[0], q[1])
          c.stroke()
        }
      quads
        .map((quad) =>
          quad.map((p) => {
            const far = Math.hypot(...p)
            return turn(p.map((v) => v * (1 - melt) + (v / far) * 1.45 * melt) as Vec)
          }),
        )
        .map((quad) => ({ quad, z: quad.reduce((s, p) => s + p[2], 0) }))
        .sort((a, b) => a.z - b.z)
        .forEach(({ quad }) => {
          const [a, b, , d] = quad
          const u = b.map((v, i) => v - a[i])
          const v = d.map((q, i) => q - a[i])
          const normal = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
          const size = Math.hypot(...normal) || 1
          const light = Math.max(0, (normal[0] * -0.4 + normal[1] * 0.75 + normal[2] * 0.55) / size)
          const shade = Math.round(92 + light * 130)
          c.beginPath()
          quad.map(put).forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
          c.closePath()
          c.fillStyle = `rgb(${shade} ${shade} ${shade})`
          c.fill()
          c.strokeStyle = '#ff9d2e'
          c.lineWidth = (n > 4 ? 1 : 1.8) * k
          c.stroke()
        })
    }
    draw.current()
    const ro = new ResizeObserver(() => draw.current())
    ro.observe(el)
    return () => ro.disconnect()
  }, [round])

  const by = (dx: number, dy: number) => {
    spin.current.y += dx
    spin.current.x = Math.max(-1.3, Math.min(1.3, spin.current.x + dy))
    draw.current()
  }
  return (
    <div className="toy-stage bg-[#3b3b3b]">
      <canvas
        ref={canvas}
        role="img"
        aria-label="The default cube. Drag to turn it."
        className="absolute inset-0 size-full cursor-grab touch-none active:cursor-grabbing"
        onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
        onPointerMove={(e) => e.buttons && by(e.movementX * 0.012, e.movementY * 0.012)}
      />
      <label className="toy-slider">
        <span>Subdivide</span>
        <input type="range" min="0" max="5" step="1" value={round} onChange={(e) => setRound(Number(e.target.value))} />
      </label>
    </div>
  )
}
