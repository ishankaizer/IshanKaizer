import { useCallback, useEffect, useRef, useState } from 'react'
import { sound } from '@/lib/sound'
import { findClip, type Clip } from '@/lib/clips'
import { music, type Track } from '@/data/music'
import type { Deck } from '@/three/turntable'

/** A moment of nothing. Playing it during the tap is what lets a phone play the real clip later. */
const SILENCE = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA='

/** The one after it on the shelf. */
const after = (track: Track) => music.tracks[(music.tracks.indexOf(track) + 1) % music.tracks.length]
const wait = (ms: number) => new Promise((done) => window.setTimeout(done, ms))

type Status = 'empty' | 'loading' | 'playing' | 'paused' | 'ended' | 'missing'

/**
 * What is on the deck, and the sound that goes with it. When a clip runs out
 * the next record on the shelf goes on by itself, until somebody stops it.
 */
export function useRecordPlayer() {
  const audio = useRef<HTMLAudioElement | null>(null)
  const deck = useRef<Deck | null>(null)
  const turn = useRef(0)
  const skipped = useRef(0)
  const [track, setTrack] = useState<Track | null>(null)
  const [clip, setClip] = useState<Clip | null>(null)
  const [status, setStatus] = useState<Status>('empty')
  const now = useRef({ track, status })
  now.current = { track, status }

  const play = useCallback(async (next: Track, byItself = false): Promise<void> => {
    const mine = ++turn.current
    if (!byItself) skipped.current = 0
    const el = (audio.current ??= new Audio())
    el.pause()
    el.onended = null
    el.src = SILENCE
    void el.play().catch(() => {})
    setTrack(next)
    setClip(null)
    setStatus('loading')
    const search = findClip(next.title, next.artist).catch(() => null)
    // The arm only moves while the player is on screen. The music should not wait for it.
    await Promise.race([deck.current?.load(next), wait(2600)])
    const hit = await search
    if (mine !== turn.current) return
    sound('thud')
    setClip(hit)
    if (!hit) {
      deck.current?.finish()
      setStatus('missing')
      if (byItself && skipped.current++ < 4) {
        await wait(900)
        if (mine === turn.current) return play(after(next), true)
      }
      return
    }
    el.src = hit.audio
    el.preservesPitch = false
    el.playbackRate = 1
    el.muted = false
    el.onended = () => {
      if (mine === turn.current) void play(after(next), true)
    }
    void findClip(after(next).title, after(next).artist).catch(() => null)
    try {
      await el.play()
      if (mine === turn.current) setStatus('playing')
    } catch {
      if (mine !== turn.current) return
      deck.current?.run(false)
      setStatus('paused')
    }
  }, [])

  const stop = useCallback(() => {
    if (now.current.status !== 'playing') return
    audio.current?.pause()
    deck.current?.run(false)
    setStatus('paused')
  }, [])

  const next = useCallback(() => {
    const on = now.current.track
    void play(on ? after(on) : music.tracks[0])
  }, [play])

  const toggle = useCallback(() => {
    const el = audio.current
    const { track: on, status: is } = now.current
    if (is === 'loading') return
    if (!on || !el) return void play(music.tracks[Math.floor(Math.random() * music.tracks.length)])
    if (is === 'playing') stop()
    else if (is === 'paused') {
      deck.current?.run(true)
      el.play().then(
        () => setStatus('playing'),
        () => deck.current?.run(false),
      )
    } else void play(on)
  }, [play, stop])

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

  return { track, clip, status, play, toggle, stop, next, hand, deck }
}

export type RecordPlayerState = ReturnType<typeof useRecordPlayer>
