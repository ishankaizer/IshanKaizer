import { Suspense } from 'react'
import { Outlet, ScrollRestoration } from 'react-router-dom'
import { LongDog } from '@/components/dog/long-dog'
import { RouteMaskProvider } from '@/components/common/route-mask'
import { CustomCursor } from './custom-cursor'
import { Nav } from './nav'
import { Footer } from './footer'

export function RootLayout() {
  return (
    <RouteMaskProvider>
      <CustomCursor />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:rounded-md focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-paper"
      >
        Skip to content
      </a>
      <span id="top" aria-hidden />
      <Nav />
      <div className="sheets">
      <LongDog />
      <main id="main">
        <Suspense fallback={<div className="min-h-[60svh]" aria-hidden />}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
      </div>
      <ScrollRestoration />
    </RouteMaskProvider>
  )
}
