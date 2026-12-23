import { useState } from 'react'

const marks = ['*', '^', 'o', '#', '~']

/** Two things in this code can be changed. Everything under it is the output. */
export function PythonToy() {
  const [rows, setRows] = useState(6)
  const [mark, setMark] = useState(0)
  const m = marks[mark]
  const knob = 'inline-flex min-h-8 items-center rounded bg-[#ffd35c] px-2 font-bold text-[#1b191e]'
  return (
    <div className="toy-stage flex flex-col bg-[#1c2733] p-4 font-receipt text-[clamp(0.72rem,2.9vw,0.92rem)] leading-relaxed text-[#e9f0f5] sm:p-6">
      <div>
        <p>
          for i in range(
          <span className="mx-1 inline-flex items-center gap-1">
            <button type="button" aria-label="Fewer rows" className={knob} onClick={() => setRows((r) => Math.max(1, r - 1))}>
              -
            </button>
            <output aria-label="Rows" className="min-w-[2ch] text-center font-bold text-[#ffd35c]">
              {rows}
            </output>
            <button type="button" aria-label="More rows" className={knob} onClick={() => setRows((r) => Math.min(9, r + 1))}>
              +
            </button>
          </span>
          ):
        </p>
        <p className="whitespace-pre-wrap pl-[4ch]">
          print(&quot; &quot; * ({rows} - i) + &quot;
          <button type="button" aria-label="Change the character" className={knob} onClick={() => setMark((v) => (v + 1) % marks.length)}>
            {m}
          </button>
          &quot; * (2 * i + 1))
        </p>
      </div>
      <pre className="mt-4 min-h-0 flex-1 overflow-hidden border-t border-white/20 pt-3 font-receipt leading-[1.25] text-[#9fe0b0]" aria-label="Output">
        {Array.from({ length: rows }, (_, i) => ' '.repeat(rows - i) + m.repeat(2 * i + 1)).join('\n')}
      </pre>
    </div>
  )
}
