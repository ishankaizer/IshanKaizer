import { useEffect, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { prefersStill } from '@/lib/motion'

const FRAMES = 24
const cell = (n: number) => ({
  backgroundImage: 'url(/toys/elephant.webp)',
  backgroundSize: '600% 400%',
  backgroundPosition: `${((n % 6) / 5) * 100}% ${(Math.floor(n / 6) / 3) * 100}%`,
})

/** 24 photos of an elephant from 1887. Drag along them and she walks. */
export function PremiereToy() {
  const [frame, setFrame] = useState(0)
  const [rolling, setRolling] = useState(() => !prefersStill())
  useEffect(() => {
    if (!rolling) return
    const t = window.setInterval(() => setFrame((f) => (f + 1) % FRAMES), 95)
    return () => window.clearInterval(t)
  }, [rolling])

  return (
    <div className="toy-stage flex flex-col bg-[#1b191e] p-3">
      <div role="img" aria-label="An elephant walking, photographed by Eadweard Muybridge" className="mx-auto aspect-[260/186] min-h-0 flex-1" style={cell(frame)} />
      <div className="mt-3 flex items-center gap-3">
        <button
          type="button"
          aria-label={rolling ? 'Pause' : 'Play'}
          onClick={() => setRolling((r) => !r)}
          className="grid size-11 shrink-0 place-items-center rounded-full bg-[#fbeed3] text-[#1b191e]"
        >
          {rolling ? <Pause className="size-4 fill-current" /> : <Play className="size-4 fill-current" />}
        </button>
        <div className="relative h-14 min-w-0 flex-1">
          <div aria-hidden className="absolute inset-0 grid grid-cols-8 overflow-hidden rounded">
            {Array.from({ length: 8 }, (_, i) => (
              <span key={i} className="border-r border-[#1b191e]" style={{ ...cell(i * 3), backgroundColor: '#888' }} />
            ))}
          </div>
          <span aria-hidden className="pointer-events-none absolute -inset-y-1.5 w-[3px] rounded bg-[#ffd35c]" style={{ left: `calc(${(frame / (FRAMES - 1)) * 100}% - 1px)` }} />
          <input
            type="range"
            aria-label="Frame"
            min="0"
            max={FRAMES - 1}
            value={frame}
            onPointerDown={() => setRolling(false)}
            onChange={(e) => {
              setRolling(false)
              setFrame(Number(e.target.value))
            }}
            className="absolute inset-0 size-full cursor-ew-resize opacity-0"
          />
        </div>
      </div>
    </div>
  )
}
