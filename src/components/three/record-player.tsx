import { useEffect } from 'react'
import { Pause, Play } from 'lucide-react'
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
  const { track, clip, status, toggle } = player
  const on = status === 'playing' || status === 'loading'
  return (
    <div className="mt-8 flex min-h-[10rem] sm:min-h-[7.5rem] items-start gap-4">
      <button
        type="button"
        onClick={toggle}
        aria-label={on ? 'Pause' : 'Play'}
        className="grid size-14 shrink-0 place-items-center rounded-full bg-ink text-paper transition-transform active:scale-95"
      >
        {on ? <Pause className="size-5 fill-current" /> : <Play className="size-5 translate-x-px fill-current" />}
      </button>
      <div className="min-w-0 pt-1" aria-live="polite">
        <p className="title line-clamp-2 text-xl text-ink sm:text-2xl">{track ? track.title : 'Nothing on yet'}</p>
        <p className="mt-0.5 line-clamp-1 text-ink-soft">
          {status === 'missing' ? 'No clip for this one, but it’s on Spotify.' : track ? track.artist : 'Pick a record, or let me pick.'}
        </p>
        {track && (
          <p className="mt-1 flex flex-wrap gap-x-5 text-sm font-semibold text-ink">
            <a href={spotify(track)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center underline decoration-2 underline-offset-4 sm:min-h-8">
              Whole song on Spotify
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
  )
}
