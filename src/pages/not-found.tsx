import { Link } from 'react-router-dom'
import { Seo } from '@/components/common/seo'
import { Container } from '@/components/common/container'
import { Button } from '@/components/ui/button'

export function NotFoundPage() {
  return (
    <>
      <Seo title="Not found" path="/404" />
      <section className="grid min-h-[70svh] place-items-center py-24">
        <Container className="text-center">
          <h1 className="display text-5xl text-ink md:text-7xl">
            Nothing here
          </h1>
          <p className="mx-auto mt-4 max-w-sm text-ink-soft">
            This page doesn&rsquo;t exist, or I moved it.
          </p>
          <Button asChild variant="brand" className="mt-8">
            <Link to="/">Back home</Link>
          </Button>
        </Container>
      </section>
    </>
  )
}
