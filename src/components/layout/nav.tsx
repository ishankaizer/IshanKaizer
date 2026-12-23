import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Container } from '@/components/common/container'
import { Wordmark } from '@/components/common/wordmark'
import { SoundToggle } from './sound-toggle'
import { ThemeToggle } from './theme-toggle'
import { site } from '@/data/site'
import { cn } from '@/lib/utils'

const links = [
  { label: 'Work', href: '/#work' },
  { label: 'About', href: '/#about' },
  { label: 'Experience', href: '/#experience' },
  { label: 'Contact', href: '#contact' },
]

interface Under {
  ground: string
  ink: string
}

/** The colour of the section passing under the bar, so the bar is part of it. */
function under(was: Under | null): Under | null {
  const el = document.elementsFromPoint(4, 72).find((e) => e.matches('.sheet, .work'))
  const css = el && getComputedStyle(el)
  const work = el?.matches('.work')
  const ground = css?.getPropertyValue(work ? '--work-bg' : '--sheet') || 'var(--paper)'
  const ink = css?.getPropertyValue(work ? '--work-ink' : '--ink') || 'inherit'
  return was?.ground === ground && was.ink === ink ? was : { ground, ink }
}

export function Nav() {
  const [sheet, setSheet] = useState<Under | null>(null)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const onScroll = (e?: Event) => {
      if (e?.type === 'transitionrun' && !(e.target as Element).matches('.work')) return
      setSheet((was) => (window.scrollY > 8 ? under(was) : null))
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    // Picking another project recolours the section without a scroll.
    document.addEventListener('transitionrun', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      document.removeEventListener('transitionrun', onScroll)
    }
  }, [])

  // Lock body scroll while the mobile sheet is open.
  useEffect(() => {
    document.documentElement.style.overflow = open ? 'hidden' : ''
    return () => {
      document.documentElement.style.overflow = ''
    }
  }, [open])

  return (
    <header
      className={cn(
        'sticky top-0 z-50 transition-colors duration-300',
        open ? 'bg-paper' : sheet ? 'bg-[var(--nav)]' : 'bg-transparent',
      )}
      style={sheet && !open ? ({ '--nav': sheet.ground, '--ink': sheet.ink, '--foreground': sheet.ink, color: sheet.ink } as React.CSSProperties) : undefined}
    >
      <Container className="flex h-16 max-w-[1680px] items-center justify-between gap-4">
        <Link to="/" aria-label={`${site.name}, home`} className="shrink-0">
          <Wordmark />
        </Link>

        <nav className="hidden items-center gap-8 md:flex" aria-label="Primary">
          {links.map((l) => (
            <Link
              key={l.href}
              to={l.href}
              className="nav-highlight font-semibold text-ink"
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <SoundToggle />
          <ThemeToggle />
          <Button asChild variant="outline" size="sm">
            <a href={site.resumeUrl} target="_blank" rel="noopener noreferrer">
              Résumé
            </a>
          </Button>
        </div>

        <div className="flex items-center md:hidden">
          <SoundToggle className="size-11" />
          <ThemeToggle className="size-11" />
          <button
            type="button"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
            className="inline-grid size-11 place-items-center rounded-full text-ink"
          >
            {open ? <X className="size-6" /> : <Menu className="size-6" />}
          </button>
        </div>
      </Container>

      {open && (
        <div className="h-[calc(100dvh-4rem)] overflow-y-auto bg-paper md:hidden">
          <Container className="flex flex-col py-4">
            {links.map((l) => (
              <Link
                key={l.href}
                to={l.href}
                onClick={() => setOpen(false)}
                className="display py-2.5 text-4xl text-ink"
              >
                {l.label}
              </Link>
            ))}
            <Button asChild variant="brand" size="lg" className="mt-6 w-fit">
              <a href={site.resumeUrl} target="_blank" rel="noopener noreferrer">
                Résumé
              </a>
            </Button>
          </Container>
        </div>
      )}
    </header>
  )
}
