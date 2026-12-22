import { Container } from '@/components/common/container'
import { SectionHeader } from '@/components/common/section-header'
import { CopyButton } from '@/components/common/copy-button'
import { Pinned } from '@/components/common/pinned'
import { WriteToMe } from '@/components/three/write-to-me'
import { site } from '@/data/site'

export function Footer() {
  const year = new Date().getFullYear()
  const socials = site.socials.filter((s) => s.href.startsWith('http'))

  return (
    <footer id="contact" className="scroll-mt-16 overflow-x-clip bg-paper-2">
      <Container className="max-w-[1360px] pt-20 sm:pt-28">
        <SectionHeader title="Need me? Here’s where to find me." className="max-w-4xl" />
        <div className="mt-10 lg:mt-6">
          <WriteToMe />
        </div>
      </Container>

      <Container className="relative max-w-[1360px] pb-8 pt-20 lg:pt-28">
        <Pinned
          src="/stickers/money-sign.webp"
          variant="polaroid"
          caption="career plan"
          className="right-[31%] top-14 hidden w-32 xl:block"
          tilt={5}
        />
        <Pinned
          src="/stickers/deer-blessin.webp"
          variant="pinned"
          className="right-[21%] top-20 hidden w-28 xl:block"
          tilt={-6}
        />
        <div className="grid gap-10 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <a
              href={`mailto:${site.email}`}
              className="display block w-fit py-2 whitespace-nowrap text-[clamp(1.2rem,6.1vw,2.6rem)] text-ink transition-colors hover:text-brand-strong"
            >
              {site.email}
            </a>
            <p className="text-lg text-ink-soft">
              {site.location}, <a href={`tel:${site.phone.replaceAll(' ', '')}`} className="inline-block py-2 hover:text-brand-strong">{site.phone}</a>
            </p>
            <CopyButton value={site.email} label="Copy email" className="mt-5" />
          </div>

          <nav aria-label="Social" className="flex flex-col lg:items-end">
            {socials.map((s) => (
              <a
                key={s.label}
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                className="py-2 text-lg font-semibold text-ink underline decoration-ink/30 decoration-2 underline-offset-4 transition-colors hover:text-brand-strong hover:decoration-current"
              >
                {s.label}
              </a>
            ))}
          </nav>
        </div>

        <div className="mt-14 flex flex-wrap items-center justify-between gap-x-8 gap-y-2 text-ink-mute">
          <p>
            © {year} {site.name}. Designed and built in Bengaluru.
          </p>
          <a href="#top" className="py-2 font-semibold transition-colors hover:text-ink">
            Back to top
          </a>
        </div>
      </Container>
    </footer>
  )
}
