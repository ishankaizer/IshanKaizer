import { useState } from 'react'
import { cn } from '@/lib/utils'

/** Square album sleeve with a name-tile fallback if the image fails. */
export function AlbumCover({ title, src, className }: { title: string; src?: string; className?: string }) {
  const [failed, setFailed] = useState(false)
  return (
    <span className={cn('relative block aspect-square overflow-hidden rounded-[3px] bg-brand shadow-md', className)}>
      {src && !failed ? (
        <img
          src={src}
          alt=""
          draggable={false}
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="size-full object-cover"
        />
      ) : (
        <span aria-hidden className="absolute inset-0 grid place-items-center p-4 text-center">
          <span className="title line-clamp-5 text-xl text-white">{title}</span>
        </span>
      )}
    </span>
  )
}
