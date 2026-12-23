import { useEffect, useRef, useState } from 'react'

/** Traces a picture into flat colours, however many you ask for. */
export function CorelToy() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [colours, setColours] = useState(4)
  const [picture, setPicture] = useState<HTMLImageElement>()
  useEffect(() => {
    const img = new Image()
    img.onload = () => setPicture(img)
    img.src = '/toys/blowfish.webp'
  }, [])

  useEffect(() => {
    const el = canvas.current
    if (!el || !picture) return
    const w = (el.width = 420)
    const h = (el.height = Math.round((w * picture.naturalHeight) / picture.naturalWidth))
    const c = el.getContext('2d', { willReadFrequently: true })!
    c.filter = colours < 9 ? 'blur(1.6px)' : 'none'
    c.drawImage(picture, 0, 0, w, h)
    if (colours > 8) return
    const image = c.getImageData(0, 0, w, h)
    const px = image.data
    // A few rounds of k-means over a sample is what "trace bitmap" boils down to.
    const lum = (i: number) => px[i] * 0.3 + px[i + 1] * 0.6 + px[i + 2] * 0.1
    const sample: number[] = []
    for (let i = 0; i < px.length; i += 4 * 97) sample.push(i)
    sample.sort((a, b) => lum(a) - lum(b))
    const pick = Array.from({ length: colours }, (_, k) => {
      const i = sample[Math.floor(((k + 0.5) / colours) * sample.length)]
      return [px[i], px[i + 1], px[i + 2]]
    })
    const nearest = (i: number) => {
      let best = 0
      let far = Infinity
      for (let k = 0; k < pick.length; k++) {
        const d = (px[i] - pick[k][0]) ** 2 + (px[i + 1] - pick[k][1]) ** 2 + (px[i + 2] - pick[k][2]) ** 2
        if (d < far) {
          far = d
          best = k
        }
      }
      return best
    }
    for (let round = 0; round < 6; round++) {
      const sum = pick.map(() => [0, 0, 0, 0])
      for (const i of sample) {
        const s = sum[nearest(i)]
        s[0] += px[i]
        s[1] += px[i + 1]
        s[2] += px[i + 2]
        s[3]++
      }
      sum.forEach((s, k) => s[3] && (pick[k] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]]))
    }
    for (let i = 0; i < px.length; i += 4) {
      const [r, g, b] = pick[nearest(i)]
      px[i] = r
      px[i + 1] = g
      px[i + 2] = b
    }
    c.putImageData(image, 0, 0)
  }, [picture, colours])

  return (
    <div className="toy-stage bg-[#f4efe2]">
      <canvas ref={canvas} role="img" aria-label={`A blowfish drawn in ${colours} colours`} className="absolute inset-0 size-full object-cover" />
      <label className="toy-slider">
        <span className="min-w-[6.5rem]">{colours > 8 ? 'All of them' : `${colours} colours`}</span>
        <input type="range" min="2" max="9" step="1" value={colours} onChange={(e) => setColours(Number(e.target.value))} />
      </label>
    </div>
  )
}
