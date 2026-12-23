import { useEffect, useRef, useState } from 'react'
import { drag, nudge } from './drag'

const asks = ['Can the logo be bigger?', 'Bit more', 'It doesn’t pop', 'Make it pop', 'My wife says bigger', 'Perfect. Now smaller']

/** Resize the logo. The client has the file open too. */
export function FigmaToy() {
  const [size, setSize] = useState({ w: 0.3, h: 0.24 })
  const [client, setClient] = useState({ x: 0.86, y: 0.84, says: '' })
  const [mine, setMine] = useState(false)
  const turn = useRef(0)
  const timers = useRef<number[]>([])
  const latest = useRef(size)
  latest.current = size

  const quiet = () => {
    timers.current.forEach(clearTimeout)
    timers.current = []
  }
  const interfere = () => {
    quiet()
    const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms))
    const corner = () => ({ x: 0.5 + latest.current.w / 2, y: 0.46 + latest.current.h / 2 })
    later(() => setClient({ ...corner(), says: '' }), 700)
    later(() => {
      const last = turn.current % asks.length === asks.length - 1
      setMine(false)
      const next = last ? { w: 0.16, h: 0.13 } : { w: Math.min(0.86, latest.current.w + 0.16), h: Math.min(0.74, latest.current.h + 0.13) }
      latest.current = next
      setSize(next)
      setClient({ ...corner(), says: asks[turn.current++ % asks.length] })
    }, 1500)
  }
  useEffect(() => {
    interfere()
    return quiet
    // Runs once: he starts asking as soon as the file is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const set = (w: number, h: number) => setSize({ w: Math.min(0.9, Math.max(0.08, w)), h: Math.min(0.8, Math.max(0.08, h)) })
  const handle = {
    ...drag((x, y) => {
      quiet()
      setMine(true)
      set(Math.abs(x - 0.5) * 2, Math.abs(y - 0.46) * 2)
    }, interfere),
    onKeyDown: nudge((dx, dy) => {
      setMine(true)
      set(latest.current.w + dx * 0.04, latest.current.h + dy * 0.04)
      interfere()
    }),
  }
  const glide = mine ? '' : 'transition-[width,height,transform] duration-500'

  return (
    <div data-stage className="toy-stage bg-[#e4e4e4]">
      <div
        className={`absolute left-1/2 top-[46%] -translate-x-1/2 -translate-y-1/2 bg-white outline-2 outline-[#0d99ff] ${glide}`}
        style={{ width: `${size.w * 100}%`, height: `${size.h * 100}%` }}
      >
        <svg viewBox="0 0 100 60" preserveAspectRatio="none" className="size-full" aria-hidden>
          <rect width="100" height="60" fill="#c22f1f" />
          <text x="50" y="42" textAnchor="middle" fontSize="36" fontWeight="800" fill="#fff" textLength="80" lengthAdjust="spacingAndGlyphs">
            logo
          </text>
        </svg>
        {['left-0 top-0 cursor-nwse-resize', 'left-full top-0 cursor-nesw-resize', 'left-0 top-full cursor-nesw-resize', 'left-full top-full cursor-nwse-resize'].map((at, i) => (
          <button
            key={at}
            type="button"
            aria-label="Resize the logo"
            tabIndex={i === 3 ? 0 : -1}
            {...handle}
            className={`absolute grid size-11 -translate-x-1/2 -translate-y-1/2 touch-none place-items-center ${at}`}
          >
            <span className="size-3 border-2 border-[#0d99ff] bg-white" />
          </button>
        ))}
        <span className="absolute left-1/2 top-full mt-2 -translate-x-1/2 whitespace-nowrap rounded bg-[#0d99ff] px-1.5 text-xs font-semibold text-white">
          {Math.round(size.w * 640)} × {Math.round(size.h * 480)}
        </span>
      </div>
      <div
        className="pointer-events-none absolute z-10 transition-[left,top] duration-700 ease-in-out"
        style={{ left: `${client.x * 100}%`, top: `${client.y * 100}%` }}
      >
        <svg viewBox="0 0 20 20" className="size-6 drop-shadow" aria-hidden>
          <path d="M2 2l6 16 2.500-7L17.500 8.500z" fill="#8f3ddb" stroke="#fff" strokeWidth="1.500" />
        </svg>
        <span
          aria-live="polite"
          className={`absolute top-5 whitespace-nowrap rounded-full bg-[#8f3ddb] px-3 py-1 text-sm font-semibold text-white ${client.x > 0.5 ? 'right-0' : 'left-4'}`}
        >
          {client.says || 'Client'}
        </span>
      </div>
    </div>
  )
}
