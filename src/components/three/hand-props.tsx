import { useEffect, useRef } from 'react'
import { useTheme } from '@/components/theme/theme-context'
import { useStage } from './use-stage'

/** Wired to the site's own light and dark themes. */
export function LightSwitch() {
  const { theme, toggle } = useTheme()
  const now = useRef({ theme, toggle })
  now.current = { theme, toggle }
  const { canvas, stage, ready } = useStage(async (el, onLost) => {
    const { createSwitch } = await import('@/three/hands')
    return createSwitch(el, now.current.theme === 'light', () => now.current.toggle(), onLost)
  })
  useEffect(() => stage?.set(theme === 'light'), [stage, theme])
  return <canvas ref={canvas} data-ready={ready} data-cursor="grow" role="img" aria-label="A light switch for the site" className="stage-canvas" />
}

export function Blob() {
  const { canvas, ready } = useStage(async (el, onLost) => {
    const { createBlob } = await import('@/three/hands')
    return createBlob(el, onLost)
  })
  return <canvas ref={canvas} data-ready={ready} data-cursor="grow" role="img" aria-label="A soft pink blob you can poke and pull" className="stage-canvas" />
}
