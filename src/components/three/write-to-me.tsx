import { useEffect, useState } from 'react'
import { RotateCw, Send } from 'lucide-react'
import { CopyButton } from '@/components/common/copy-button'
import { site } from '@/data/site'
import { cn } from '@/lib/utils'
import { useStage } from './use-stage'

/** Stamps to choose from: old South Indian matchbox labels. */
const stamps = [
  { src: '/labels/blue-bird.webp', label: 'Blue bird' },
  { src: '/labels/cobra.webp', label: 'Cobra' },
  { src: '/labels/cow-head.webp', label: 'Cow' },
  { src: '/labels/chillies.webp', label: 'Chillies' },
]

/**
 * Ishan's own postcard in 3D, and a form that writes on its blank side as you
 * type. Posting it opens the visitor's mail app with the words filled in: the
 * site has no server, so nothing is sent or stored from here.
 */
export function WriteToMe({ onPost }: { onPost?: () => void }) {
  const [message, setMessage] = useState('')
  const [from, setFrom] = useState('')
  const [stamp, setStamp] = useState(stamps[0].src)
  const [posted, setPosted] = useState(false)
  const { canvas, stage, ready } = useStage(async (el, onLost) => {
    const { createPostcard } = await import('@/three/postcard')
    return createPostcard(el, { onLost })
  })

  useEffect(() => {
    stage?.write({ message, from: from.trim(), stamp })
  }, [stage, message, from, stamp])

  const text = `${message.trim()}${from.trim() ? `\n\n${from.trim()}` : ''}`
  const mailto = `mailto:${site.email}?subject=${encodeURIComponent(
    from.trim() ? `A postcard from ${from.trim()}` : 'A postcard for you',
  )}&body=${encodeURIComponent(text)}`

  const field =
    'w-full rounded-lg border border-ink/30 bg-card px-4 py-3 text-lg text-ink placeholder:text-ink-mute focus-visible:border-ink'

  return (
    <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-12">
      <div className="relative -mx-5 sm:mx-0">
        <div className="relative aspect-[1.45] lg:aspect-[1.5]">
          <img
            src="/contact/postcard-back.webp"
            width={717}
            height={456}
            alt="Postcard, handwritten: Contact me. To Ishan Kaizer. Whether it is an opportunity, a collaboration, or simply a hello, your letter will always find its way. Addressed to you, wherever you are. Love, me."
            loading="lazy"
            decoding="async"
            data-ready={ready}
            className="stage-flat absolute inset-0 m-auto h-auto w-[86%]"
          />
          <canvas
            ref={canvas}
            data-ready={ready}
            data-cursor="grow"
            role="img"
            aria-label="Ishan's postcard. One side is a photo of him lying on a rock by the sea, the other fills in with your message."
            className="stage-canvas absolute inset-0"
          />
        </div>
        {ready && (
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => stage?.flip()}
              className="inline-flex min-h-11 items-center gap-2 rounded-full px-4 font-semibold text-ink transition-colors hover:bg-ink hover:text-paper"
            >
              <RotateCw className="size-4" />
              Turn it over
            </button>
          </div>
        )}
      </div>

      <form
        className="leaflet flex flex-col gap-5 rounded-xl p-5 sm:p-7"
        onSubmit={(e) => {
          e.preventDefault()
          stage?.send()
          setPosted(true)
          onPost?.()
          window.location.href = mailto
        }}
      >
        <label className="block">
          <span className="mb-1.5 block font-semibold text-ink">Your message</span>
          <textarea
            required
            rows={4}
            maxLength={600}
            value={message}
            onFocus={() => stage?.show('reply')}
            onChange={(e) => {
              setMessage(e.target.value)
              setPosted(false)
              stage?.show('reply')
            }}
            className={cn(field, 'resize-y')}
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block font-semibold text-ink">Your name</span>
          <input
            type="text"
            autoComplete="name"
            maxLength={40}
            value={from}
            onFocus={() => stage?.show('reply')}
            onChange={(e) => setFrom(e.target.value)}
            className={field}
          />
        </label>
        <fieldset>
          <legend className="mb-1.5 font-semibold text-ink">Stamp</legend>
          <div className="flex gap-2">
            {stamps.map((s) => (
              <label
                key={s.src}
                className="grid h-[4.5rem] w-14 cursor-pointer place-items-center rounded-lg border-[3px] border-transparent p-1 transition-colors has-[:checked]:border-brand has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand"
              >
                <input
                  type="radio"
                  name="stamp"
                  value={s.src}
                  checked={stamp === s.src}
                  onChange={() => {
                    setStamp(s.src)
                    stage?.show('reply')
                  }}
                  className="sr-only"
                />
                <img src={s.src} alt={s.label} loading="lazy" className="h-full w-auto object-contain" />
              </label>
            ))}
          </div>
        </fieldset>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            className="inline-flex min-h-12 items-center gap-2 rounded-full bg-brand px-7 font-semibold text-white transition-[background-color,transform] hover:bg-ink hover:text-paper active:scale-[0.97]"
          >
            <Send className="size-4" />
            Post it
          </button>
          {message.trim() && <CopyButton value={text} label="Copy message" />}
        </div>
        <p role="status" className="min-h-6 text-ink-soft">
          {posted
            ? `It should be open in your mail app now. If not, copy it and mail me at ${site.email}.`
            : 'This opens your mail app.'}
        </p>
      </form>
    </div>
  )
}
