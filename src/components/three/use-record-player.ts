import { useCallback, useEffect, useRef, useState } from 'react'
import { sound } from '@/lib/sound'
import { findClip, type Clip } from '@/lib/clips'
import { music, type Track } from '@/data/music'
import type { Deck } from '@/three/turntable'

/** A moment of nothing. Playing it during the tap is what lets a phone play the real clip later. */
const SILENCE = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA='

type Status = 'empty' | 'loading' | 'playing' | 'paused' | 'ended' | 'missing'

/** What is on the deck, and the sound that goes with it. */
export function useRecordPlayer() {
  const audio = useRef<HTMLAudioElement | null>(null)
  const deck = useRef<Deck | null>(null)
  const turn = useRef(0)
  const [track, setTrack] = useState<Track | null>(null)
  const [clip, setClip] = useState<Clip | null>(null)
  const [status, setStatus] = useState<Status>('empty')
  const now = useRef({ track, status })
  now.current = { track, status }

  const play = useCallback(async (next: Track) => {
    const mine = ++turn.current
    const el = (audio.current ??= new Audio())
    el.pause()
    el.onended = null
    el.src = SILENCE
    void el.play().catch(() => {})
    setTrack(next)
    setClip(null)
    setStatus('loading')
    const search = findClip(next.title, next.artist).catch(() => null)
    await deck.current?.load(next)
    const hit = await search
    if (mine !== turn.current) return
    sound('thud')
    setClip(hit)
    if (!hit) {
      deck.current?.finish()
      setStatus('missing')
      return
    }
    el.src = hit.audio
    el.preservesPitch = false
    el.playbackRate = 1
    el.muted = false
    el.onended = () => {
      deck.current?.finish()
      setStatus('ended')
    }
    try {
      await el.play()
      if (mine === turn.current) setStatus('playing')
    } catch {
      if (mine !== turn.current) return
      deck.current?.run(false)
      setStatus('paused')
    }
  }, [])

  const toggle = useCallback(() => {
    const el = audio.current
    const { track: on, status: is } = now.current
    if (is === 'loading') return
    if (!on || !el) return void play(music.tracks[Math.floor(Math.random() * music.tracks.length)])
    if (is === 'playing') {
      el.pause()
      deck.current?.run(false)
      setStatus('paused')
    } else if (is === 'paused') {
      deck.current?.run(true)
      el.play().then(
        () => setStatus('playing'),
        () => deck.current?.run(false),
      )
    } else void play(on)
  }, [play])

  /** A hand on the platter drags the sound with it. */
  const hand = useCallback((rate: number | null) => {
    const el = audio.current
    if (!el || now.current.status !== 'playing') return
    if (rate === null) {
      el.playbackRate = 1
      el.muted = false
      return
    }
    el.muted = Math.abs(rate) < 0.12
    el.playbackRate = Math.min(3, Math.max(0.25, Math.abs(rate)))
  }, [])

  useEffect(
    () => () => {
      turn.current++
      audio.current?.pause()
    },
    [],
  )

  return { track, clip, status, play, toggle, hand, deck }
}

export type RecordPlayerState = ReturnType<typeof useRecordPlayer>
