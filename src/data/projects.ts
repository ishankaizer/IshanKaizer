import type { Project } from '@/types'
import { caseStudyBySlug } from './case-studies'

/**
 * Card metadata lives here; long-form `study` content is attached from
 * ./case-studies by slug. Order defines the selected-work sequence.
 * Cover images resolve from /public/projects/<slug>/cover.webp when present.
 */
const base: Omit<Project, 'study'>[] = [
  {
    slug: 'park-it',
    title: 'Park IT',
    tagline: 'A smart-parking app that turns circling for a spot into a two-tap reservation.',
    disciplines: ['UX/UI', 'Product'],
    role: 'UX Research & Product Design',
    featured: true,
    cover: '/projects/park-it/cover.webp',
    toy: { action: 'Book a spot', ground: '#b9f35f', ink: '#14170c' },
  },
  {
    slug: 'wellbell',
    title: 'WellBell',
    tagline: 'A connected pill dispenser that helps seniors take the right dose at the right time.',
    disciplines: ['Industrial Design', 'UX/UI'],
    role: 'Industrial & Interaction Design',
    featured: true,
    cover: '/projects/wellbell/cover.webp',
    toy: { action: 'Open the lid', ground: '#c5cff2', ink: '#1b2547' },
  },
  {
    slug: 'soul-ai',
    title: 'Soul AI',
    tagline: 'A pocket device that puts every AI tool behind one dial, so switching between them stops breaking your flow.',
    disciplines: ['Product'],
    role: 'Product Design',
    featured: true,
    cover: '/projects/soul-ai/cover.webp',
    toy: { action: 'Turn the dial', ground: '#14162e', ink: '#e9ecff' },
  },
  {
    slug: 'materia',
    title: 'Materia',
    tagline: 'A material-discovery platform for interior designers, shipped as a working React product.',
    disciplines: ['Product', 'UX/UI', 'Visualization'],
    role: 'Product Design & Front-end',
    featured: true,
    cover: '/projects/materia/cover.webp',
    toy: { action: 'Shuffle the samples', ground: '#d48f6c', ink: '#25100a' },
  },
  {
    slug: 'levelstretch',
    title: 'Levelstretch',
    tagline: 'A self-leveling ambulance stretcher that streams live vitals to the hospital en route.',
    disciplines: ['Industrial Design', 'Product'],
    role: 'Industrial Design & IoT',
    featured: true,
    cover: '/projects/levelstretch/cover.webp',
    toy: { action: 'Hit a pothole', ground: '#ff83b7', ink: '#36091e' },
  },
  {
    slug: 'binkli',
    title: 'Binkli',
    tagline: 'A retro image-effects lab: halftone, duotone, riso and glitch, live in the browser.',
    disciplines: ['UX/UI'],
    role: 'Design & Build',
    featured: true,
    external: 'https://binkli.vercel.app',
    cover: '/projects/binkli/cover.webp',
    coverPosition: 'center',
    toy: { action: 'Next effect', ground: '#ffcf3d', ink: '#241b00' },
  },
  {
    slug: 'divien',
    title: 'Divien',
    tagline: 'A 3D spatial brainstorming tool that grows a coral sculpture of everything a brief could mean, then fuses branches into ideas you would not reach alone.',
    disciplines: ['Product', 'Visualization', 'UX/UI'],
    role: 'Product Design & Front-end',
    featured: true,
    external: 'https://divien.vercel.app/',
    cover: '/projects/divien/cover.webp',
    coverPosition: 'center',
    toy: { action: 'Regrow it', ground: '#0d5680', ink: '#eef8ff' },
  },
  {
    slug: 'miscellaneous',
    title: 'Miscellaneous',
    tagline: 'Packaging, posters, stickers and other graphic work, including the Palkia blind-box series.',
    disciplines: ['Branding', 'Graphic Design'],
    role: 'Graphic & Packaging Design',
    featured: true,
    cover: '/projects/miscellaneous/cover.webp',
    toy: { action: 'Open the box', ground: '#422553', ink: '#f8ecff' },
  },
]

/** Number of rendered deck slides per project (public/projects/<slug>/slides). */
const SLIDE_COUNTS: Record<string, number> = {
  'park-it': 11,
  wellbell: 6,
  levelstretch: 7,
  miscellaneous: 12,
  materia: 13,
  'soul-ai': 34,
}

function slidePaths(slug: string): string[] {
  const n = SLIDE_COUNTS[slug] ?? 0
  return Array.from(
    { length: n },
    (_, i) => `/projects/${slug}/slides/${String(i + 1).padStart(2, '0')}.webp`,
  )
}

export const projects: Project[] = base.map((p) => ({
  ...p,
  study: caseStudyBySlug[p.slug],
  slides: slidePaths(p.slug),
}))

export function getProject(slug: string): Project | undefined {
  return projects.find((p) => p.slug === slug)
}

export const featuredProjects = projects.filter((p) => p.featured)

/** Projects with a readable case study. Drives /work/:slug and prev/next. */
export const caseStudies = projects.filter((p) => p.study)

export function getAdjacentCaseStudies(slug: string) {
  const i = caseStudies.findIndex((p) => p.slug === slug)
  if (i === -1) return { prev: undefined, next: undefined }
  const prev = i > 0 ? caseStudies[i - 1] : caseStudies[caseStudies.length - 1]
  const next = i < caseStudies.length - 1 ? caseStudies[i + 1] : caseStudies[0]
  return { prev, next }
}
