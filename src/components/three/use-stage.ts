import { useEffect, useRef, useState } from 'react'
import { idle } from '@/lib/idle'

interface Disposable {
  dispose: () => void
}

/** What a scene factory gets: its canvas, and a way to say the GPU gave up. */
export type StageFactory<T> = (canvas: HTMLCanvasElement, onLost: () => void) => Promise<T>

/** Scenes are built one at a time, in quiet moments, so they never pile up. */
let queue: Promise<unknown> = Promise.resolve()

/**
 * Runs a three.js scene on a canvas, loading the library only as the canvas
 * gets near the viewport. `ready` flips once the first frame has been drawn;
 * until then, and whenever WebGL is missing or too slow, the caller keeps
 * showing its flat version.
 */
export function useStage<T extends Disposable>(create: StageFactory<T>) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const factory = useRef(create)
  const [stage, setStage] = useState<T | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const el = canvas.current
    if (!el) return
    let gone = false
    let made: T | undefined
    const fail = () => {
      if (gone) return
      setStage(null)
      setFailed(true)
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        io.disconnect()
        queue = queue
          .then(idle)
          .then(() => (gone ? undefined : factory.current(el, fail)))
          .then((result) => {
            if (!result) return
            if (gone) return result.dispose()
            made = result
            setStage(result)
          })
          .catch(fail)
      },
      { rootMargin: '700px 0px' },
    )
    // Let the page's own first paint go ahead of the 3D.
    const timer = window.setTimeout(() => io.observe(el), 120)
    return () => {
      gone = true
      window.clearTimeout(timer)
      io.disconnect()
      made?.dispose()
    }
  }, [])

  return { canvas, stage, ready: stage !== null, failed }
}
