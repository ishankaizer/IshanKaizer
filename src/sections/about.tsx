import { Container } from '@/components/common/container'
import { Pinned } from '@/components/common/pinned'
import { Portrait } from '@/components/common/portrait'
import { about } from '@/data/about'

export function About() {
  return (
    <section id="about" aria-label="About" className="relative scroll-mt-16 overflow-hidden">
      {/* Portrait, behind the text: right-anchored, faded, masked into paper. */}
      <Portrait
        alt=""
        className="pointer-events-none absolute inset-y-0 right-0 hidden h-full w-[48%] opacity-60 [mask-image:linear-gradient(to_left,black_20%,transparent_92%)] md:block"
      />

      <Container className="relative py-24 sm:py-32 lg:py-44">
        <p className="display max-w-[13ch] text-[clamp(2.6rem,7vw,6rem)] text-ink md:max-w-[12ch]">{about.statement}</p>
        <p className="mt-10 max-w-xl text-lg text-ink-soft sm:text-xl">{about.sub}</p>

        <Portrait className="mt-12 aspect-[4/5] w-full max-w-xs rounded-lg md:hidden" />

        <Pinned
          src="/stickers/monkey-thinking.webp"
          variant="polaroid"
          caption="deciding"
          className="right-[4%] top-14 hidden w-36 md:block lg:top-16 lg:w-40"
          tilt={6}
        />
        <Pinned
          src="/stickers/dolphins-key-to-life.webp"
          variant="taped"
          className="bottom-10 left-[64%] hidden w-36 md:block lg:w-44"
          tilt={-5}
        />
      </Container>
    </section>
  )
}
