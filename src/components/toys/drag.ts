import type { PointerEvent } from 'react'

/**
 * Pointer handlers for something you drag. `onMove` gets the position inside
 * the nearest `[data-stage]`, from 0 to 1 each way.
 */
export function drag(onMove: (x: number, y: number) => void, onEnd?: () => void) {
  const at = (e: PointerEvent<Element>) => {
    const box = e.currentTarget.closest('[data-stage]')!.getBoundingClientRect()
    const unit = (v: number) => Math.min(1, Math.max(0, v))
    onMove(unit((e.clientX - box.left) / box.width), unit((e.clientY - box.top) / box.height))
  }
  return {
    onPointerDown: (e: PointerEvent<Element>) => {
      if (e.button !== 0) return
      e.currentTarget.setPointerCapture(e.pointerId)
      at(e)
    },
    onPointerMove: (e: PointerEvent<Element>) => {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) at(e)
    },
    onPointerUp: () => onEnd?.(),
    onPointerCancel: () => onEnd?.(),
  }
}

/** Arrow keys for the same thing. */
export const nudge = (by: (dx: number, dy: number) => void) => (e: React.KeyboardEvent) => {
  const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
  if (!step) return
  e.preventDefault()
  by(step[0], step[1])
}
