import { Seo } from '@/components/common/seo'
import { Hero } from '@/sections/hero'
import { SelectedWork } from '@/sections/selected-work'
import { About } from '@/sections/about'
import { Experience } from '@/sections/experience'
import { Apart } from '@/sections/apart'
import { Music } from '@/sections/music'
import { Skills } from '@/sections/skills'
import { Likes } from '@/sections/likes'

export function HomePage() {
  return (
    <>
      <Seo />
      <Hero />
      <SelectedWork />
      <About />
      <Music />
      <Experience />
      <Apart />
      <Skills />
      <Likes />
    </>
  )
}
