import { useEffect, useRef, useState } from 'react'

/** Rub the picture out. */
export function PhotoshopToy() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const picture = useRef<HTMLImageElement | null>(null)
  const last = useRef<{ x: number; y: number } | null>(null)
  const [gone, setGone] = useState(0)

  const lay = () => {
    const el = canvas.current
    const img = picture.current
    if (!el || !img) return
    const box = el.getBoundingClientRect()
    if (!box.width) return
    const k = Math.min(2, window.devicePixelRatio || 1)
    el.width = box.width * k
    el.height = box.height * k
    const c = el.getContext('2d')!
    const s = (el.width * 0.64) / img.naturalWidth
    c.drawImage(img, (el.width - img.naturalWidth * s) / 2, 0, img.naturalWidth * s, img.naturalHeight * s)
    setGone(0)
  }
  useEffect(() => {
    const img = new Image()
    img.onload = () => {
      picture.current = img
      lay()
    }
    img.src = '/toys/cow.webp'
  }, [])

  const rub = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const el = e.currentTarget
    const box = el.getBoundingClientRect()
    const k = el.width / box.width
    const p = { x: (e.clientX - box.left) * k, y: (e.clientY - box.top) * k }
    const c = el.getContext('2d')!
    c.globalCompositeOperation = 'destination-out'
    c.lineWidth = 46 * k
    c.lineCap = 'round'
    c.beginPath()
    c.moveTo((last.current ?? p).x, (last.current ?? p).y)
    c.lineTo(p.x, p.y + 0.01)
    c.stroke()
    c.globalCompositeOperation = 'source-over'
    last.current = p
  }
  const count = () => {
    last.current = null
    const el = canvas.current
    if (!el) return
    // A thumbnail is plenty to count holes in.
    const small = document.createElement('canvas')
    small.width = small.height = 40
    const c = small.getContext('2d', { willReadFrequently: true })!
    c.drawImage(el, 0, 0, 40, 40)
    const { data } = c.getImageData(0, 0, 40, 40)
    let clear = 0
    for (let i = 3; i < data.length; i += 4) if (data[i] < 90) clear++
    setGone(clear / 1600)
  }

  return (
    <div className="toy-stage toy-checks">
      <canvas
        ref={canvas}
        role="img"
        aria-label="A cow in a top hat and monocle that you can rub out"
        className="absolute inset-0 size-full touch-none"
        style={{ cursor: 'crosshair' }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          rub(e)
        }}
        onPointerMove={(e) => last.current && rub(e)}
        onPointerUp={count}
        onPointerCancel={count}
      />
      <p className="toy-note pointer-events-none left-3 top-3" aria-live="polite">
        {gone === 0 ? 'Eraser, 46 px' : gone < 0.35 ? 'Hey' : gone < 0.75 ? 'He was wearing his best hat' : 'Well, that’s one way to remove a background'}
      </p>
      {gone > 0 && (
        <button type="button" className="toy-button absolute bottom-3 right-3" onClick={lay}>
          Undo
        </button>
      )}
    </div>
  )
}
