import { useState } from 'react'
import { ArrowUp, ArrowUpRight } from 'lucide-react'
import { Container } from '@/components/common/container'
import { SectionHeader } from '@/components/common/section-header'
import { CopyButton } from '@/components/common/copy-button'
import { Head } from '@/components/dog/ends'
import { WriteToMe } from '@/components/three/write-to-me'
import { site } from '@/data/site'

/**
 * Where the dog ends up. The top half is the postcard you can write on, the
 * bottom half is one big matchbox label with everything else on it, and he
 * stands on its lower edge. Post something and he carries it off.
 */
export function Footer() {
  const year = new Date().getFullYear()
  const socials = site.socials.filter((s) => s.href.startsWith('http'))
  const [mail, setMail] = useState(false)

  return (
    <footer id="contact" data-tone="chilli" className="sheet scroll-mt-16 overflow-x-clip">
      <Container className="max-w-[1360px] pt-24 sm:pt-32">
        <SectionHeader title="Need me? Here’s where to find me." className="max-w-4xl" />
        <div className="mt-10 lg:mt-8">
          <WriteToMe onPost={() => setMail(true)} />
        </div>
      </Container>

      <Container className="max-w-[1360px] pb-6 pt-16 sm:pb-8 lg:pt-24">
        <div className="match-label">
          <div className="grid gap-y-10 px-5 pt-9 sm:px-10 sm:pt-12 lg:min-h-[31rem] lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-x-6">
            <div className="lg:pb-12">
              <a
                href={`mailto:${site.email}`}
                className="display -ml-0.5 block w-fit py-2 whitespace-nowrap text-[clamp(1.15rem,5.7vw,3rem)] text-ink transition-colors hover:text-brand-strong"
              >
                {site.email}
              </a>
              <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-3">
                <CopyButton value={site.email} label="Copy email" className="border-ink/60 hover:text-[#c22f1f]" />
                <a href={`tel:${site.phone.replaceAll(' ', '')}`} className="inline-block py-2 text-lg font-semibold text-ink hover:text-brand-strong">
                  {site.phone}
                </a>
              </div>

              <nav aria-label="Social" className="mt-10 flex flex-wrap gap-x-8 gap-y-1 lg:mt-14">
                {socials.map((s) => (
                  <a
                    key={s.label}
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="title inline-flex items-center gap-1.5 py-2 text-2xl text-ink transition-colors hover:text-brand-strong sm:text-3xl"
                  >
                    {s.label}
                    <ArrowUpRight aria-hidden className="size-6" />
                  </a>
                ))}
              </nav>
            </div>

            <Head holding={mail ? '/contact/postcard-back.webp' : undefined} className="-mb-[3px] ml-2 self-end sm:ml-auto lg:mr-[calc(var(--girth)*0.9)]" />
          </div>

          <div className="match-label__strip flex flex-wrap items-center justify-between gap-x-8 gap-y-1 px-5 py-3 sm:px-10">
            <p className="font-semibold">
              © {year} {site.name}. Made in Bengaluru.
            </p>
            <a href="#top" className="inline-flex min-h-11 items-center gap-2 font-semibold underline-offset-4 hover:underline">
              Follow the dog back up
              <ArrowUp aria-hidden className="size-5" />
            </a>
          </div>
        </div>
      </Container>
    </footer>
  )
}
