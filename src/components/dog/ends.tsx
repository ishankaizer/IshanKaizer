import { useEffect, useId, useRef, useState } from 'react'
import { sound } from '@/lib/sound'
import { prefersStill } from '@/lib/motion'
import { cn } from '@/lib/utils'

/** The quilt as an SVG fill, at the same scale as the rest of him. */
function Quilt({ id, skin, tall = 1 }: { id: string; skin: string; tall?: number }) {
  return (
    <pattern id={id} width="230" height={230 * tall} patternUnits="userSpaceOnUse" patternTransform="rotate(8)">
      <image href={`/print/${skin}.webp`} width="230.5" height={230 * tall + 0.5} preserveAspectRatio="none" />
    </pattern>
  )
}

const stitch = { fill: 'none', stroke: '#fff3df', strokeOpacity: 0.85, strokeWidth: 2.5, strokeDasharray: '11 8' }
/** Brass paper fastener, where a moving part is held on. */
const Pin = ({ x, y }: { x: number; y: number }) => (
  <g>
    <circle cx={x} cy={y} r="9" fill="#d9a62e" stroke="#1b191e" strokeWidth="2.5" />
    <circle cx={x - 2.5} cy={y - 3} r="2.6" fill="#fff0c0" />
  </g>
)

/**
 * The end that wags. Drawn on a 150 unit thick body, the same as the head, so
 * `--girth` scales both. The marker tells the rest of the dog where to start.
 */
export function Rump({ className }: { className?: string }) {
  const id = useId()
  const [glad, setGlad] = useState(0)
  return (
    <div className={cn('dog-end pointer-events-none', className)} style={{ width: 'calc(var(--girth) * 1.9)' }}>
      <svg viewBox="0 0 285 330" className="block w-full overflow-visible" aria-hidden>
        <defs>
          <Quilt id={id} skin="rays" tall={344 / 440} />
        </defs>
        <g className="dog-edge" strokeWidth="7" strokeLinejoin="round">
          <g key={glad} className={cn('dog-tail', glad > 0 && 'dog-tail--glad')}>
            <path d="M92 118C58 104 40 66 34 14C32 2 15 2 14 16C12 78 30 134 78 158Z" fill={`url(#${id})`} />
          </g>
          <path d="M176 200L180 296C168 298 166 322 182 324H232C246 322 240 298 224 296L230 200Z" fill="#8f5a63" />
          <path
            d="M285 75H128C72 75 42 108 42 152C42 198 78 225 128 225H285"
            fill={`url(#${id})`}
          />
          <path d="M66 168C60 216 84 250 92 296C80 300 78 322 94 324H146C162 322 156 298 138 294C142 262 172 246 170 196C166 140 74 122 66 168Z" fill={`url(#${id})`} />
        </g>
        <path d="M84 176C82 214 102 250 110 292M285 150H190" {...stitch} />
        <Pin x={122} y={178} />
      </svg>
      <button
        type="button"
        tabIndex={-1}
        aria-hidden
        className="pointer-events-auto absolute inset-0 rounded-full"
        onClick={() => {
          setGlad((g) => g + 1)
          sound('boing')
        }}
      />
      <span data-dog="rump" aria-hidden className="absolute inset-x-0" style={{ top: 'calc(150 / 330 * 100%)', height: 0 }} />
    </div>
  )
}

/** The end that barks. Eyes follow the pointer; boop him and he says so. */
export function Head({ className, holding }: { className?: string; holding?: string }) {
  const id = useId()
  const root = useRef<HTMLDivElement>(null)
  const pupil = useRef<SVGGElement>(null)
  const skull = useRef<SVGGElement>(null)
  const [barks, setBarks] = useState(0)

  useEffect(() => {
    const el = root.current
    if (!el || prefersStill()) return
    let seen = false
    const io = new IntersectionObserver(([e]) => (seen = e.isIntersecting))
    io.observe(el)
    const look = (e: PointerEvent) => {
      if (!seen) return
      const r = el.getBoundingClientRect()
      const dx = e.clientX - (r.left + r.width * 0.33)
      const dy = e.clientY - (r.top + r.height * 0.24)
      const far = Math.hypot(dx, dy) || 1
      pupil.current?.setAttribute('transform', `translate(${((dx / far) * 5).toFixed(1)} ${((dy / far) * 5).toFixed(1)})`)
      // Facing left, so things further down make him dip his nose.
      const tip = Math.max(-9, Math.min(7, (-dy / window.innerHeight) * 14))
      if (skull.current) skull.current.style.transform = `rotate(${tip.toFixed(1)}deg)`
    }
    window.addEventListener('pointermove', look, { passive: true })
    return () => {
      io.disconnect()
      window.removeEventListener('pointermove', look)
    }
  }, [])

  return (
    <div ref={root} className={cn('dog-end', className)} style={{ width: 'calc(var(--girth) * 3.05)' }}>
      <svg viewBox="0 0 458 440" className="block w-full overflow-visible" aria-hidden>
        <defs>
          <Quilt id={id} skin="olive" tall={428 / 440} />
          <Quilt id={`${id}e`} skin="spider" />
        </defs>
        <g className="dog-edge" strokeWidth="7" strokeLinejoin="round">
          <path d="M306 300L304 400C292 402 266 406 264 422C264 432 270 434 280 434H342C352 434 354 424 352 410L362 300Z" fill="#6d6455" />
          <path d="M458 175H372C322 175 306 158 300 116L186 128C184 186 172 220 176 262C180 304 214 325 262 325H458" fill={`url(#${id})`} />
          <path d="M226 262L224 398C208 402 184 406 182 422C182 432 188 434 198 434H262C272 434 276 424 274 410L290 262C284 226 232 226 226 262Z" fill={`url(#${id})`} />
        </g>
        <path d="M458 250H330M256 280L246 396" {...stitch} />
        <Pin x={258} y={264} />

        <g ref={skull} className="dog-skull">
          <g key={`j${barks}`} className={cn('dog-jaw', barks > 0 && 'dog-jaw--bark')}>
            <path d="M58 146C70 176 118 192 176 188L190 140Z" fill="#6d6455" className="dog-edge" strokeWidth="7" strokeLinejoin="round" />
            <path d="M74 150C88 168 116 174 140 170L150 146Z" fill="#e8677f" />
          </g>
          <path
            d="M302 132C304 76 262 34 206 38C168 42 152 74 118 86C86 96 48 92 26 108C8 124 16 154 44 158C92 164 132 160 160 172C214 196 296 190 302 132Z"
            fill={`url(#${id})`}
            className="dog-edge"
            strokeWidth="7"
            strokeLinejoin="round"
          />
          <ellipse cx="28" cy="116" rx="20" ry="16" fill="#1b191e" />
          <ellipse cx="22" cy="110" rx="6" ry="3.500" fill="#fff" opacity="0.75" />
          <path d="M52 150C84 152 108 142 122 124" fill="none" stroke="#1b191e" strokeWidth="6" strokeLinecap="round" />
          <circle cx="168" cy="94" r="17" fill="#fffaf0" stroke="#1b191e" strokeWidth="5" />
          <g ref={pupil}>
            <circle cx="168" cy="94" r="8.500" fill="#1b191e" />
            <circle cx="165" cy="91" r="2.600" fill="#fff" />
          </g>
          <path d="M146 68C156 58 174 56 184 64" fill="none" stroke="#1b191e" strokeWidth="6" strokeLinecap="round" />
          <g key={`e${barks}`} className={cn('dog-ear', barks > 0 && 'dog-ear--flap')}>
            <path
              d="M232 74C264 58 304 84 318 134C332 186 316 236 284 238C254 240 242 198 236 160C232 130 216 88 232 74Z"
              fill={`url(#${id}e)`}
              className="dog-edge"
              strokeWidth="7"
              strokeLinejoin="round"
            />
            <path d="M250 92C276 92 294 122 300 154C306 188 298 214 286 220" {...stitch} />
          </g>
          <Pin x={250} y={90} />
          {holding && (
            <image href={holding} x="-44" y="104" width="112" height="84" preserveAspectRatio="xMidYMid meet" transform="rotate(-9 12 146)" />
          )}
        </g>
      </svg>
      {barks > 0 && (
        <span key={barks} aria-hidden className="dog-woof display">
          {['Woof', 'Boop', 'Hey!', 'Again'][(barks - 1) % 4]}
        </span>
      )}
      <button
        type="button"
        aria-label="Boop the dog"
        data-cursor="grow"
        className="absolute left-0 top-[6%] h-[40%] w-[68%] rounded-[40%]"
        onClick={() => {
          setBarks((b) => b + 1)
          sound('bark')
        }}
      />
      <span data-dog="chest" aria-hidden className="absolute right-0" style={{ top: 'calc(250 / 440 * 100%)', width: 'calc(var(--girth) * 0.1)', height: 0 }} />
    </div>
  )
}
