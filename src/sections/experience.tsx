import { useEffect, useId, useRef, useState } from 'react'
import { Barcode } from '@/components/common/barcode'
import { Container } from '@/components/common/container'
import { Pinned } from '@/components/common/pinned'
import { SectionHeader } from '@/components/common/section-header'
import { useStage } from '@/components/three/use-stage'
import { experience, receipt } from '@/data/experience'
import { site } from '@/data/site'
import type { ExperienceRole } from '@/types'

/** The perforation: how far apart the holes are, and how big. */
const PITCH = 13
const HOLE = 6
const DEEP = 3

/**
 * The bottom edge of the receipt. Holes are bitten out along it, and the bits
 * of paper between them tear a little unevenly.
 */
function perforated(width: number) {
  const n = Math.round(width / PITCH)
  const pts = ['0 0', '100% 0']
  for (let i = n - 1; i >= 0; i--) {
    const x = (k: number) => `${(((i + k) / n) * 100).toFixed(2)}%`
    const h = HOLE / PITCH / 2
    const nib = (k: number) => `calc(100% - ${(((i * 37 + k * 53) % 11) / 5).toFixed(1)}px)`
    pts.push(`${x(1)} ${nib(1)}`, `${x(0.5 + h)} ${nib(2)}`, `${x(0.5 + h)} calc(100% - ${DEEP + 3}px)`)
    pts.push(`${x(0.5 - h)} calc(100% - ${DEEP + 3}px)`, `${x(0.5 - h)} ${nib(3)}`, `${x(0)} ${nib(4)}`)
  }
  return `polygon(${pts.join(', ')})`
}

function receiptDate() {
  return new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
}

function Row({ role, index }: { role: ExperienceRole; index: number }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  return (
    <li className="py-3">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className="receipt-row grid w-full cursor-pointer grid-cols-[2.4ch_1fr] gap-x-4 text-left sm:grid-cols-[2.4ch_1fr_auto]"
      >
        <span>{String(index + 1).padStart(2, '0')}</span>
        <span className="min-w-0">
          <span className="block font-bold">{role.role}</span>
          <span className="block text-[0.92em]">
            {role.org}
            {role.location ? `, ${role.location}` : ''}
          </span>
          {/* Narrow paper stacks the date under the item. */}
          <span className="mt-1 block text-[0.88em] sm:hidden">{role.when}</span>
          <span className="mt-1 block text-[0.85em] tracking-[0.08em]">
            [{open ? '-' : '+'}] {open ? 'less' : 'more'}
          </span>
        </span>
        <span className="hidden whitespace-nowrap text-right text-[0.9em] sm:block">{role.when}</span>
      </button>
      <div id={id} className="receipt-fold" data-open={open} inert={!open}>
        <ul className="flex flex-col gap-2 overflow-hidden pl-[2.4ch] text-[0.92em] normal-case">
          {role.points.map((p) => (
            <li key={p.slice(0, 24)} className="flex gap-2 first:pt-2.5">
              <span aria-hidden>*</span>
              <span>{p}</span>
            </li>
          ))}
        </ul>
      </div>
    </li>
  )
}

function Rule() {
  return <span aria-hidden className="receipt-rule my-3 block" />
}

const picture = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = reject
    image.src = src
  })

/** Prints the stub onto the same paper as the rest, holes and cutter teeth included. */
async function printStub(width: number, height: number, scale: number) {
  const [paper, wear] = await Promise.all([
    picture('/experience/paper.webp'),
    picture('/experience/wear.webp'),
    document.fonts.load('700 20px "B612 Mono"', 'É'),
    document.fonts.load('400 20px "B612 Mono"'),
  ])
  const sheet = document.createElement('canvas')
  sheet.width = Math.round(width * scale)
  sheet.height = Math.round(height * scale)
  const c = sheet.getContext('2d')!
  c.scale(scale, scale)
  const lay = (image: HTMLImageElement) => {
    const k = image.naturalWidth / width
    c.drawImage(image, 0, image.naturalHeight * 0.52, image.naturalWidth, height * k, 0, 0, width, height)
  }
  lay(paper)
  c.fillStyle = '#23201c'
  c.textAlign = 'center'
  const line = (text: string, y: number, size: number, bold = false, tall = 1) => {
    c.save()
    c.translate(width / 2, y)
    c.scale(1, tall)
    c.font = `${bold ? 700 : 400} ${size}px "B612 Mono", monospace`
    c.fillText(text, 0, 0)
    c.restore()
  }
  const big = Math.min(34, width * 0.075)
  line(receipt.stub.title.toUpperCase(), height * 0.5, big, true, 1.6)
  line(receipt.stub.hint.toUpperCase(), height * 0.72, Math.min(15, width * 0.037))
  lay(wear)

  c.globalCompositeOperation = 'destination-out'
  const n = Math.round(width / PITCH)
  for (let i = 0; i < n; i++) c.fillRect(((i + 0.5) / n) * width - HOLE / 2, 0, HOLE, DEEP)
  // The cutter leaves fine teeth.
  c.beginPath()
  c.moveTo(0, height)
  const teeth = Math.round(width / 5)
  for (let i = 0; i <= teeth; i++) c.lineTo((i / teeth) * width, height - (i % 2 ? 2.6 : 0.3))
  c.lineTo(width, height)
  c.fill()
  return sheet
}

/**
 * The end of the receipt. Pull it and it tears along the holes, which opens
 * the résumé; a tap or Enter does the same by itself. Then a new one prints.
 */
function Stub() {
  const link = useRef<HTMLAnchorElement>(null)
  const down = useRef<{ x: number; y: number; far: boolean } | null>(null)
  const { canvas, stage, ready } = useStage(async (el) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) throw new Error('still')
    const { createStub } = await import('@/three/receipt-stub')
    return createStub(el, { print: printStub, target: link.current! })
  })

  return (
    <div className="relative">
      <a
        ref={link}
        href={site.resumeUrl}
        target="_blank"
        rel="noopener noreferrer"
        draggable={false}
        data-ready={ready}
        data-cursor="grow"
        className="receipt-stub relative z-[6] flex h-44 touch-pan-y select-none flex-col items-center justify-center text-center font-receipt uppercase"
        onPointerDown={(e) => {
          if (!stage || e.button !== 0) return
          e.currentTarget.setPointerCapture(e.pointerId)
          down.current = { x: e.clientX, y: e.clientY, far: false }
          stage.grab(e.clientX, e.clientY)
        }}
        onPointerMove={(e) => {
          const from = down.current
          if (!from) {
            if (e.pointerType === 'mouse') stage?.hover(e.clientX, e.clientY)
            return
          }
          if (Math.hypot(e.clientX - from.x, e.clientY - from.y) > 6) from.far = true
          stage?.move(e.clientX, e.clientY)
        }}
        onPointerUp={() => {
          const far = down.current?.far
          const torn = stage?.drop()
          if (far && torn) window.open(site.resumeUrl, '_blank', 'noopener')
          // The click that follows still needs to know this was a pull.
          window.setTimeout(() => (down.current = null))
        }}
        onPointerCancel={() => {
          stage?.drop()
          down.current = null
        }}
        onPointerLeave={() => stage?.hover(null)}
        onClick={(e) => {
          if (down.current?.far) e.preventDefault()
          else stage?.pull()
        }}
      >
        <span className="text-[clamp(1.6rem,7.5vw,2.1rem)] font-bold leading-none [transform:scaleY(1.6)]">{receipt.stub.title}</span>
        <span className="mt-6 text-[0.8rem] sm:text-[0.95rem]">{receipt.stub.hint}</span>
      </a>
      {/* Room around the stub for it to bend, swing and fall. */}
      <div className="pointer-events-none absolute left-1/2 top-[-60px] z-[5] h-[42rem] w-[min(100vw,60rem)] -translate-x-1/2">
        <canvas ref={canvas} aria-hidden data-ready={ready} className="stage-canvas" />
      </div>
    </div>
  )
}

export function Experience() {
  const paper = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(640)

  useEffect(() => {
    const el = paper.current
    if (!el) return
    const ro = new ResizeObserver(() => setWidth(el.offsetWidth))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  return (
    <section id="experience" className="relative z-[1] scroll-mt-16 overflow-x-clip pb-20 pt-20 sm:pb-28 sm:pt-28 lg:pt-32">
      <Container>
        <SectionHeader title={receipt.heading} description={receipt.lead} />
      </Container>

      <div className="receipt-world relative mx-auto mt-14 w-[calc(100%-2rem)] max-w-[640px] sm:mt-20">
        <div aria-hidden className="receipt-shadow" />
        <div ref={paper} className="receipt-paper relative" style={{ clipPath: perforated(width) }}>
          <div className="px-6 pb-12 pt-12 font-receipt text-[0.86rem] uppercase leading-snug tracking-[0.02em] sm:px-10 sm:text-[0.95rem]">
            <p className="text-center text-[clamp(1.7rem,8vw,2.6rem)] font-bold leading-none tracking-normal [transform:scaleY(1.5)]">
              {site.name}
            </p>
            <p className="mt-6 text-center">{receipt.period}</p>

            <p className="mt-8">Order #{receipt.order}</p>
            <p>{receiptDate()}</p>
            <Rule />
            <p className="grid grid-cols-[2.4ch_1fr] gap-x-4 sm:grid-cols-[2.4ch_1fr_auto]">
              <span>No</span>
              <span>Item</span>
              <span className="hidden sm:block">When</span>
            </p>
            <Rule />
            <ol className="divide-y divide-dashed divide-[rgba(33,29,23,0.28)]">
              {experience.map((role, i) => (
                <Row key={role.role + role.when} role={role} index={i} />
              ))}
            </ol>
            <Rule />
            <p className="flex justify-between">
              <span>Items</span>
              <span>{String(experience.length).padStart(2, '0')}</span>
            </p>
            <p className="flex items-center justify-between text-[1.3em] font-bold">
              <span>Total</span>
              <span>{receipt.total}</span>
            </p>
            <Rule />
            <p>Card: **** **** **** 2026</p>
            <p>Auth code: {receipt.auth}</p>
            <p className="mt-9 text-center">{receipt.thanks}</p>
            <Barcode text={site.url.replace('https://', '')} className="mx-auto mt-5 block h-16 w-[88%]" />
            <p className="mt-2 text-center text-[0.9em] normal-case">{site.url.replace('https://', '')}</p>
          </div>
        </div>

        {/* A new width is a new sheet. */}
        <Stub key={width} />

        {/* Margins only, never over the print. */}
        <Pinned src="/stickers/frog-glitter.webp" className="hidden w-28 lg:block" tilt={14} />
        <Pinned src="/stickers/dog-heart.webp" className="hidden w-28 lg:block" tilt={-10} />
        <Pinned src="/stickers/designer-badge.webp" className="hidden w-28 lg:block" tilt={8} />
        <Pinned src="/stickers/succeed-crazy.webp" variant="taped" className="hidden w-40 lg:block" tilt={-7} />
      </div>
    </section>
  )
}
