/** A short, legal clip of a song: Apple's public search hands out 30 seconds of most of them. */
export interface Clip {
  audio: string
  page: string
}

interface Hit {
  trackName?: string
  artistName?: string
  previewUrl?: string
  trackViewUrl?: string
}

const plain = (s: string) =>
  s
    .toLowerCase()
    .replace(/\(.*?\)|\|.*$/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()

const found = new Map<string, Promise<Clip | null>>()

async function search(term: string, country: string): Promise<Hit[]> {
  const url = `https://itunes.apple.com/search?media=music&entity=song&limit=12&country=${country}&term=${encodeURIComponent(term)}`
  const res = await fetch(url, { referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(6000) })
  if (!res.ok) throw new Error(`Search answered ${res.status}`)
  return (await res.json()).results ?? []
}

async function look(title: string, artist: string): Promise<Clip | null> {
  const name = plain(title)
  const who = plain(artist.split(',')[0])
  for (const country of ['US', 'IN']) {
    const hits = await search(`${name} ${who}`, country)
    // Only the right song by the right artist: a wrong one is worse than none.
    const hit = hits.find((h) => {
      const t = plain(h.trackName ?? '')
      return h.previewUrl && (t.startsWith(name) || name.startsWith(t)) && t && plain(h.artistName ?? '').includes(who)
    })
    if (hit?.previewUrl) return { audio: hit.previewUrl, page: hit.trackViewUrl ?? '' }
  }
  return null
}

/** Looks a song up once. A failed request is forgotten, so tapping again retries. */
export function findClip(title: string, artist: string): Promise<Clip | null> {
  const key = `${title}\n${artist}`
  let clip = found.get(key)
  if (!clip) {
    clip = look(title, artist)
    clip.catch(() => found.delete(key))
    found.set(key, clip)
  }
  return clip
}
