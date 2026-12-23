import { useEffect, useState } from 'react'
import { Pause, Play, SkipForward } from 'lucide-react'
import { fullPlayer } from '@/lib/clips'
import type { Track } from '@/data/music'
import type { RecordPlayerState } from './use-record-player'
import { useStage } from './use-stage'

const spotify = ({ title, artist }: Track) =>
  `https://open.spotify.com/search/${encodeURIComponent(`${title} ${artist.split(',')[0]}`)}`

export function RecordPlayer({ player, className }: { player: RecordPlayerState; className?: string }) {
  const { deck, toggle, hand } = player
  const { canvas, stage, ready, failed } = useStage(async (el, onLost) => {
    const { createTurntable } = await import('@/three/turntable')
    return createTurntable(el, { onLost, onTap: toggle, onHand: hand })
  })
  useEffect(() => {
    deck.current = stage
    return () => {
      deck.current = null
    }
  }, [deck, stage])
  if (failed) return null
  return (
    <div className={className}>
      <canvas ref={canvas} data-ready={ready} data-cursor="grow" role="img" aria-label="A record player" className="stage-canvas" />
    </div>
  )
}

/** What is playing, with a real button for it and links to the whole song. */
export function NowPlaying({ player }: { player: RecordPlayerState }) {
  const { track, clip, status, toggle, stop, next } = player
  const [whole, setWhole] = useState<string | null>(null)
  const song = clip?.page ? fullPlayer(clip) : null
  const on = status === 'playing' || status === 'loading'
  return (
    <div className="mt-8 min-h-[10rem] sm:min-h-[7.5rem]">
    <div className="flex items-start gap-4">
      <button
        type="button"
        onClick={toggle}
        aria-label={on ? 'Pause' : 'Play'}
        className="grid size-14 shrink-0 place-items-center rounded-full bg-ink text-paper transition-transform active:scale-95"
      >
        {on ? <Pause className="size-5 fill-current" /> : <Play className="size-5 translate-x-px fill-current" />}
      </button>
      {track && (
        <button
          type="button"
          onClick={next}
          aria-label="Next record"
          className="-ml-1 grid size-14 shrink-0 place-items-center rounded-full border-2 border-ink text-ink transition-transform active:scale-95"
        >
          <SkipForward className="size-5 fill-current" />
        </button>
      )}
      <div className="min-w-0 pt-1" aria-live="polite">
        <p className="title line-clamp-2 text-xl text-ink sm:text-2xl">{track ? track.title : 'Nothing on yet'}</p>
        <p className="mt-0.5 line-clamp-1 text-ink-soft">
          {status === 'missing' ? 'No clip for this one, but it’s on Spotify.' : track ? track.artist : 'Pick a record, or let me pick.'}
        </p>
        {track && (
          <p className="mt-1 flex flex-wrap gap-x-5 text-sm font-semibold text-ink">
            {song && (
              <button
                type="button"
                aria-expanded={whole === song}
                onClick={() => {
                  stop()
                  setWhole((w) => (w === song ? null : song))
                }}
                className="inline-flex min-h-11 items-center underline decoration-2 underline-offset-4 sm:min-h-8"
              >
                {whole === song ? 'Put the player away' : 'Play the whole song'}
              </button>
            )}
            <a href={spotify(track)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center underline decoration-2 underline-offset-4 sm:min-h-8">
              Find it on Spotify
            </a>
            {clip?.page && (
              <a href={clip.page} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center underline decoration-2 underline-offset-4 sm:min-h-8">
                Clip from Apple Music
              </a>
            )}
          </p>
        )}
      </div>
    </div>
      {whole && whole === song && (
        <div className="mt-4 max-w-lg">
          <iframe
            key={whole}
            src={whole}
            title={`${track?.title} on Apple Music`}
            height="150"
            allow="autoplay *; encrypted-media *; fullscreen *; clipboard-write"
            sandbox="allow-forms allow-popups allow-same-origin allow-scripts allow-storage-access-by-user-activation allow-top-navigation-by-user-activation"
            className="block w-full overflow-hidden rounded-xl"
          />
          <p className="mt-2 text-sm text-ink-soft">Apple plays all of it if you’re signed in to Apple Music. If not, you get a preview.</p>
        </div>
      )}
    </div>
  )
}

/** Follows you down the page while a record is on, so it can always be stopped. */
export function StillPlaying({ player, away }: { player: RecordPlayerState; away: boolean }) {
  const { track, status, toggle, next } = player
  const on = status === 'playing' || status === 'loading'
  if (!track || !away || !on) return null
  return (
    <div className="leaflet fixed bottom-4 left-4 z-40 flex max-w-[calc(100vw-2rem)] items-center gap-1 rounded-full border-2 border-[#1b191e] p-1 pr-4">
      <button type="button" onClick={toggle} aria-label="Pause" className="grid size-11 shrink-0 place-items-center rounded-full bg-ink text-paper">
        <Pause className="size-4 fill-current" />
      </button>
      <button type="button" onClick={next} aria-label="Next record" className="grid size-11 shrink-0 place-items-center rounded-full">
        <SkipForward className="size-4 fill-current" />
      </button>
      <p className="min-w-0 truncate text-sm font-semibold">{track.title}</p>
    </div>
  )
}
