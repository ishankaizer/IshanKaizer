/** Damped spring. `step` returns true while there is still movement to draw. */
export class Spring {
  value: number
  target: number
  velocity = 0
  stiffness: number
  damping: number

  constructor(value = 0, stiffness = 120, damping = 18) {
    this.value = value
    this.target = value
    this.stiffness = stiffness
    this.damping = damping
  }

  set(value: number) {
    this.value = this.target = value
    this.velocity = 0
  }

  step(dt: number): boolean {
    // Fixed substeps keep it stable when a frame runs long.
    const steps = Math.max(1, Math.ceil(dt / 0.008))
    const h = dt / steps
    for (let i = 0; i < steps; i++) {
      this.velocity += ((this.target - this.value) * this.stiffness - this.velocity * this.damping) * h
      this.value += this.velocity * h
    }
    if (Math.abs(this.velocity) < 0.0008 && Math.abs(this.target - this.value) < 0.0004) {
      this.value = this.target
      this.velocity = 0
      return false
    }
    return true
  }
}

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
/** 0 to 1 between a and b, eased at both ends. */
export const ramp = (v: number, a: number, b: number) => {
  const t = clamp((v - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}
