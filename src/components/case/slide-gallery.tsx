import { slideDims } from '@/data/slide-dims'

interface SlideGalleryProps {
  slides: string[]
  projectTitle: string
  /** Looks up intrinsic slide dimensions in slide-dims.ts (see gen-slide-dims.mjs). */
  slug?: string
  className?: string
}

/**
 * The project's actual deck, shown edge-to-edge at full viewport width so the
 * work reads immersively, not inset in a reading column (see decisions.md
 * D13, D23). These slides are authored as continuous designed sections, so
 * they stack with zero gap and keep their native aspect. They lazy load, and
 * each carries its real width/height so the browser reserves the right space
 * before a heavy slide has loaded, instead of the page jumping around it
 * (see decisions.md D25). Run `node scripts/gen-slide-dims.mjs` after adding
 * or replacing slides.
 */
export function SlideGallery({
  slides,
  projectTitle,
  slug,
  className,
}: SlideGalleryProps) {
  if (!slides.length) return null
  const slugDims = slug ? slideDims[slug] : undefined
  return (
    <section aria-label={`${projectTitle}, the full deck`} className={className}>
      <div className="relative left-1/2 w-screen -translate-x-1/2">
        <div className="flex flex-col">
          {slides.map((src, i) => {
            const [w, h] = slugDims?.[i] ?? []
            return (
              <img
                key={src}
                src={src}
                alt={`${projectTitle} slide ${i + 1} of ${slides.length}`}
                width={w}
                height={h}
                loading={i === 0 ? 'eager' : 'lazy'}
                decoding="async"
                fetchPriority={i === 0 ? 'high' : undefined}
                className="block w-full align-top"
              />
            )
          })}
        </div>
      </div>
    </section>
  )
}
