import { cn } from '@/lib/utils'

/** Ishan's portrait. Decorative copies pass an empty alt. */
export function Portrait({ className, alt = 'Ishan Kaizer leaning on a balcony rail above the sea' }: { className?: string; alt?: string }) {
  return (
    <img
      src="/about/portrait.webp"
      alt={alt}
      width={1400}
      height={1860}
      loading="lazy"
      decoding="async"
      className={cn('object-cover grayscale', className)}
    />
  )
}
