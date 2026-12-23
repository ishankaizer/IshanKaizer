import { useState } from 'react'

/** The same words always make the same creature. */
function seeded(text: string) {
  let h = 2166136261
  for (const ch of text) h = Math.imul(h ^ ch.codePointAt(0)!, 16777619)
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    h ^= h >>> 16
    return (h >>> 0) / 4294967296
  }
}

const inks = ['#e2553c', '#f7c62f', '#3fa7a0', '#4a6fd0', '#ee8fa6', '#8fb23a', '#f49b4c', '#8f5ad0']

function Creature({ name }: { name: string }) {
  const r = seeded(name)
  const pick = <T,>(list: T[]) => list[Math.floor(r() * list.length)]
  const body = pick(inks)
  const other = pick(inks.filter((c) => c !== body))
  const w = 46 + r() * 34
  const h = 42 + r() * 36
  const eyes = pick([1, 2, 2, 2, 3])
  const legs = pick([2, 2, 3, 4, 6])
  const hat = pick(['none', 'party', 'horns', 'antenna', 'bow'])
  const spots = Array.from({ length: pick([0, 3, 5]) }, () => [100 + (r() - 0.5) * w * 1.1, 112 + r() * h * 0.55, 4 + r() * 6])
  const mouth = pick(['M84 122q16 16 32 0', 'M86 126h28', 'M88 130q12 -14 24 0', 'M92 122q8 20 16 0z'])
  const line = { stroke: '#1b191e', strokeWidth: 4, strokeLinejoin: 'round', strokeLinecap: 'round' } as const
  const top = 106 - h
  return (
    <svg viewBox="0 0 200 200" className="creature h-full" role="img" aria-label={`A small creature called ${name}`}>
      {Array.from({ length: legs }, (_, i) => {
        const x = 100 + ((i + 0.5) / legs - 0.5) * w * 1.5
        return <path key={i} d={`M${x} ${100 + h * 0.75}V${176}h-9`} fill="none" {...line} strokeWidth="7" />
      })}
      <path d={`M${100 - w} 104q-26 ${10 - r() * 40} -30 ${8 - r() * 40}M${100 + w} 104q26 ${10 - r() * 40} 30 ${8 - r() * 40}`} fill="none" {...line} strokeWidth="7" />
      {hat === 'horns' && <path d={`M70 ${top + 18}l-12 -30l30 16zM130 ${top + 18}l12 -30l-30 16z`} fill={other} {...line} />}
      {hat === 'antenna' && (
        <g {...line} fill={other}>
          <path d={`M100 ${top + 6}q-4 -20 12 -30`} fill="none" />
          <circle cx="114" cy={top - 26} r="8" />
        </g>
      )}
      <rect x={100 - w} y={106 - h} width={w * 2} height={h * 2} rx={Math.min(w, h) * (0.45 + r() * 0.55)} fill={body} {...line} />
      {spots.map(([x, y, s], i) => (
        <circle key={i} cx={x} cy={y} r={s} fill={other} />
      ))}
      {Array.from({ length: eyes }, (_, i) => {
        const x = 100 + (i - (eyes - 1) / 2) * 30
        return (
          <g key={i} className="creature__eye">
            <circle cx={x} cy="94" r={eyes === 1 ? 19 : 13} fill="#fff" {...line} />
            <circle cx={x + 2} cy="96" r={eyes === 1 ? 8 : 5.5} fill="#1b191e" />
          </g>
        )
      })}
      <path d={mouth} fill={mouth.endsWith('z') ? '#1b191e' : 'none'} {...line} />
      {hat === 'party' && <path d={`M80 ${top + 8}l20 -44l20 44z`} fill={other} {...line} />}
      {hat === 'bow' && <path d={`M100 ${top + 4}l-24 -14v28zM100 ${top + 4}l24 -14v28z`} fill={other} {...line} />}
    </svg>
  )
}

/** Type a name, get a guy. */
export function ClaudeCodeToy() {
  const [text, setText] = useState('Gerald')
  const [made, setMade] = useState('Gerald')
  return (
    <div className="toy-stage flex flex-col bg-[#f3e4d4]">
      <div className="min-h-0 flex-1 p-4 text-center">
        <span key={made} className="toy-born inline-block h-full">
          <Creature name={made} />
        </span>
      </div>
      <form
        className="flex gap-2 bg-[#1b191e] p-3"
        onSubmit={(e) => {
          e.preventDefault()
          setMade(text.trim() || 'Nobody')
        }}
      >
        <input
          aria-label="A name for the creature"
          value={text}
          maxLength={30}
          onChange={(e) => setText(e.target.value)}
          className="min-h-11 min-w-0 flex-1 rounded bg-white/10 px-3 font-receipt text-base text-white"
        />
        <button type="submit" className="toy-button">
          Make him
        </button>
      </form>
    </div>
  )
}
