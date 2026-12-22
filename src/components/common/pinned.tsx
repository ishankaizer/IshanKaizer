import { motion } from 'framer-motion'
import { cn } from '@/lib/utils'

type Variant = 'cutout' | 'polaroid' | 'taped' | 'pinned'

interface PinnedProps {
  src: string
  variant?: Variant
  /** Position and size classes (absolute offsets, width). */
  className?: string
  tilt?: number
  caption?: string
}

const canDrag = typeof window !== 'undefined' && window.matchMedia('(pointer: fine)').matches

/**
 * A thing stuck to the page: a die-cut sticker, or a photo in a polaroid
 * frame, taped down, or pushpinned. Decorative, so hidden from assistive tech.
 * With a mouse you can pick any of them up and leave them somewhere else; on
 * touch they stay put so they never get in the way of scrolling.
 */
export function Pinned({ src, variant = 'cutout', className, tilt = 0, caption }: PinnedProps) {
  return (
    <motion.span
      aria-hidden
      drag={canDrag}
      dragMomentum
      dragTransition={{ power: 0.18, timeConstant: 160 }}
      whileDrag={{ scale: 1.08, rotate: tilt * 0.3, zIndex: 30 }}
      className={cn(
        'pinned absolute z-[1] block',
        canDrag ? 'cursor-grab active:cursor-grabbing' : 'pointer-events-none',
        variant === 'cutout' && 'sticker',
        `pinned--${variant}`,
        className,
      )}
      style={{ rotate: tilt }}
    >
      {variant === 'pinned' && <span className="pinned__pin" />}
      {variant === 'taped' && <span className="pinned__tape" />}
      <img src={src} alt="" loading="lazy" decoding="async" draggable={false} className="block h-auto w-full select-none" />
      {caption && <span className="pinned__caption">{caption}</span>}
    </motion.span>
  )
}
