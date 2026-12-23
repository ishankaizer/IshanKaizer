/**
 * Small sounds for things you handle, made on the spot rather than loaded.
 * Off until somebody asks for them with the speaker button.
 */
export type SoundName =
  | 'click'
  | 'switch'
  | 'pop'
  | 'thud'
  | 'paper'
  | 'tear'
  | 'peel'
  | 'squish'
  | 'boing'
  | 'bell'
  | 'stone'
  | 'bubbles'
  | 'dial'
  | 'box'
  | 'bark'
  | 'strike'

const KEY = 'sound'
let on = false
try {
  on = localStorage.getItem(KEY) === 'on'
} catch {
  /* storage unavailable, sound just stays off between visits */
}
const listeners = new Set<() => void>()

export const soundIsOn = () => on
export function onSoundChange(fn: () => void) {
  listeners.add(fn)
  return () => void listeners.delete(fn)
}
export function setSound(next: boolean) {
  on = next
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off')
  } catch {
    /* as above */
  }
  listeners.forEach((fn) => fn())
  if (on) sound('pop')
}

let ctx: AudioContext | undefined
let out: GainNode
let hiss: AudioBuffer

function wake() {
  if (!ctx) {
    ctx = new AudioContext()
    out = ctx.createGain()
    out.gain.value = 0.5
    out.connect(ctx.destination)
    hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const data = hiss.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

const vary = (v: number, by = 0.08) => v * (1 + (Math.random() - 0.5) * 2 * by)

/** A pitched note that slides from one frequency to another. */
function tone(from: number, to: number, length: number, volume: number, after = 0, type: OscillatorType = 'sine') {
  const c = wake()
  const t = c.currentTime + after
  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(vary(from, 0.03), t)
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + length)
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(volume, t + 0.004)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length)
  osc.connect(gain).connect(out)
  osc.start(t)
  osc.stop(t + length + 0.02)
}

/** A burst of filtered noise: friction, paper, impact. */
function noise(freq: number, q: number, length: number, volume: number, after = 0) {
  const c = wake()
  const t = c.currentTime + after
  const src = c.createBufferSource()
  src.buffer = hiss
  const filter = c.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = vary(freq)
  filter.Q.value = q
  const gain = c.createGain()
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(volume, t + Math.min(0.012, length * 0.2))
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length)
  src.connect(filter).connect(gain).connect(out)
  src.start(t, Math.random() * 0.6)
  src.stop(t + length + 0.02)
}

const recipes: Record<SoundName, () => void> = {
  click: () => {
    noise(3200, 1.2, 0.022, 0.35)
    tone(1500, 700, 0.03, 0.12)
  },
  switch: () => {
    noise(1900, 1.5, 0.03, 0.7)
    tone(240, 110, 0.07, 0.5)
    noise(3600, 2, 0.016, 0.25, 0.035)
  },
  pop: () => tone(320, 880, 0.075, 0.32),
  thud: () => {
    tone(120, 44, 0.2, 0.9)
    noise(300, 0.8, 0.09, 0.4)
  },
  paper: () => {
    noise(4200, 0.7, 0.14, 0.2)
    noise(2600, 0.9, 0.1, 0.14, 0.07)
  },
  tear: () => {
    for (let i = 0; i < 16; i++) noise(2400 + i * 130, 1.4, 0.035, 0.18 + Math.random() * 0.22, i * 0.021)
  },
  peel: () => {
    for (let i = 0; i < 6; i++) noise(1700 + i * 320, 2.6, 0.03, 0.2, i * 0.016)
  },
  squish: () => {
    noise(520, 2.2, 0.13, 0.4)
    tone(210, 120, 0.13, 0.22)
  },
  boing: () => {
    tone(150, 330, 0.09, 0.34)
    tone(330, 190, 0.16, 0.22, 0.08)
  },
  bark: () => {
    for (const at of [0, 0.19]) {
      tone(300, 520, 0.05, 0.3, at, 'sawtooth')
      tone(520, 170, 0.11, 0.42, at + 0.04, 'sawtooth')
      noise(900, 1.2, 0.1, 0.4, at + 0.02)
    }
  },
  strike: () => {
    for (let i = 0; i < 5; i++) noise(3600 + i * 500, 1.1, 0.05, 0.3, i * 0.03)
    noise(1500, 0.6, 0.5, 0.35, 0.16)
  },
  bell: () => {
    for (const [f, v] of [[1046, 0.2], [2093, 0.08], [2793, 0.05]]) tone(f, f, 1.1, v)
    for (const [f, v] of [[1318, 0.18], [2637, 0.06]]) tone(f, f, 1.2, v, 0.17)
  },
  stone: () => {
    for (let i = 0; i < 5; i++) {
      noise(2100 + i * 160, 5, 0.045, 0.4, i * 0.055)
      tone(760 + i * 50, 640, 0.05, 0.1, i * 0.055)
    }
  },
  bubbles: () => {
    for (let i = 0; i < 9; i++) tone(340 + Math.random() * 420, 900 + Math.random() * 500, 0.06, 0.13, i * 0.075 + Math.random() * 0.04)
  },
  dial: () => {
    for (let i = 0; i < 7; i++) noise(2900, 4, 0.012, 0.32, i * 0.038)
    tone(520, 780, 0.22, 0.09, 0.26, 'triangle')
  },
  box: () => {
    noise(900, 0.9, 0.09, 0.4)
    tone(180, 90, 0.09, 0.4)
    tone(420, 1100, 0.12, 0.2, 0.14)
  },
}

export function sound(name: SoundName) {
  if (!on) return
  try {
    recipes[name]()
  } catch {
    /* no audio on this device; nothing depends on it */
  }
}
