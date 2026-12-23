import { useEffect, useRef, useState } from 'react'

const replies = [
  'Great question! Yes.',
  'You’re absolutely right.',
  'You’re right, and I was wrong. What was I wrong about?',
  'Here are 14 ideas. They are all the same idea.',
  'I can’t see your screen, but it looks amazing.',
  'You should ask Ishan. He knows everything.',
]

/** It agrees with everything. */
export function ChatToy() {
  const [log, setLog] = useState<{ me: boolean; text: string }[]>([{ me: false, text: 'Ask me anything. I’ll agree with it.' }])
  const [text, setText] = useState('Is my idea good?')
  const [busy, setBusy] = useState(false)
  const said = useRef(0)
  const timer = useRef(0)
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  useEffect(() => {
    if (end.current) end.current.scrollTop = end.current.scrollHeight
  }, [log, busy])

  return (
    <div className="toy-stage flex flex-col bg-[#fffdf8]">
      <div ref={end} className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto p-4" aria-live="polite">
        {log.map((m, i) => (
          <p key={i} className={`max-w-[82%] rounded-2xl px-4 py-2 leading-snug ${m.me ? 'self-end bg-[#1b191e] text-white' : 'self-start bg-[#e6e2d6] text-[#1b191e]'}`}>
            {m.text}
          </p>
        ))}
        {busy && (
          <p className="toy-dots self-start rounded-2xl bg-[#e6e2d6] px-4 py-3" aria-label="Typing">
            <i />
            <i />
            <i />
          </p>
        )}
      </div>
      <form
        className="flex gap-2 border-t-2 border-[#1b191e] p-3"
        onSubmit={(e) => {
          e.preventDefault()
          if (!text.trim() || busy) return
          setLog((l) => [...l.slice(-7), { me: true, text: text.trim() }])
          setText('')
          setBusy(true)
          timer.current = window.setTimeout(() => {
            setBusy(false)
            setLog((l) => [...l, { me: false, text: replies[said.current++ % replies.length] }])
          }, 900)
        }}
      >
        <input
          aria-label="Your question"
          value={text}
          maxLength={90}
          onChange={(e) => setText(e.target.value)}
          className="min-h-11 min-w-0 flex-1 rounded bg-[#1b191e]/10 px-3 text-base text-[#1b191e]"
        />
        <button type="submit" className="toy-button">
          Ask
        </button>
      </form>
    </div>
  )
}
