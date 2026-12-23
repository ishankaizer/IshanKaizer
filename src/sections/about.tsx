import { Container } from '@/components/common/container'
import { Portrait } from '@/components/common/portrait'
import { Rump } from '@/components/dog/ends'
import { about } from '@/data/about'

/** Who he is, and the back half of the dog, who is standing on his picture. */
export function About() {
  return (
    <section id="about" aria-label="About" data-tone="rose" className="sheet sheet--over scroll-mt-16">
      <Container className="grid items-end gap-x-10 gap-y-16 pb-24 pt-24 sm:pb-32 sm:pt-32 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:pb-44 lg:pt-40">
        <div className="lg:self-center">
          <p className="display text-[clamp(2.6rem,6.6vw,5.6rem)] text-ink">{about.statement}</p>
          <p className="mt-10 max-w-xl text-lg text-ink-soft sm:text-xl">{about.sub}</p>
        </div>
        <div className="relative mt-[calc(var(--girth)*1.9)] w-[min(72%,20rem)] lg:mt-[calc(var(--girth)*1.6)] lg:w-full lg:max-w-[21rem]">
          <Rump className="!absolute bottom-[calc(100%-6px)] left-[6%]" />
          <Portrait className="print-frame aspect-[4/5] w-full" />
        </div>
      </Container>
    </section>
  )
}
