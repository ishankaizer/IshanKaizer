import type { ExperienceRole } from '@/types'

/** What is printed on the receipt. The auth code is his college roll number. */
export const receipt = {
  heading: 'Where I’ve worked',
  lead: 'Tap any line to read more. Pull the end off to get my résumé.',
  period: '2022 to now',
  order: '0003',
  total: '4 YRS',
  auth: '22BID0009',
  thanks: 'Thank you for scrolling!',
  stub: { title: 'My résumé', hint: 'Pull this off to open it' },
}

export const experience: ExperienceRole[] = [
  {
    when: 'Aug 2026 – Present',
    role: 'Product Design Intern',
    org: 'Rapido',
    location: 'Bengaluru',
    points: [
      'Just joined the product design team.',
    ],
  },
  {
    when: 'Jun – Aug 2026',
    role: 'Industrial Designer',
    org: 'Sangeeth Samuel Design',
    location: 'Bengaluru',
    points: [
      'Creative director for custom trophies, from the first idea to the files for laser cutting and 3D printing.',
      'Made the trophies for the Red Bull Vallam Vali race, and a memento for Magnus Carlsen at a Tech Mahindra event.',
      'Did branding for rally racer Dhruva Chandrashekhar, RX Owners Club and others.',
    ],
  },
  {
    when: 'Feb – Jun 2026',
    role: 'Product Visualization & Design Intern',
    org: 'Material Depot',
    location: 'Bengaluru',
    points: [
      'Made product mockups and explainer graphics for materialdepot.in.',
      'Directed the 8ft × 4ft display boards in the store, so it matched the website.',
      'Wrote Python scripts for the boring Photoshop, Illustrator and CorelDRAW work, so big catalogues got done faster.',
      'Redid how vendor files and print jobs get handled, start to finish.',
    ],
  },
  {
    when: 'Nov 2025 – Feb 2026',
    role: 'Graphic Designer Intern',
    org: 'Prime Events & Conferences',
    location: 'Bengaluru',
    points: [
      'Modelled exhibition booths in Blender before they got built.',
      'Gave a wildlife magazine’s social media a fresh look that holds together.',
      'Made event graphics and edited promo videos for the big LED screens.',
    ],
  },
  {
    when: 'Aug – Oct 2025',
    role: 'Design Team Organizer',
    org: 'Gravitas Tech Fest, VIT',
    points: [
      'Led a team of 40 across design and media. We did the look of the whole fest.',
      'Worked with every other team so it all matched.',
    ],
  },
  {
    when: '2024 – 2025',
    role: 'Design Team Member, Intern',
    org: 'Riviera ’25, Gravitas ’24, CIPET Mysore',
    points: [
      'Design teams for both fests, and a plastics engineering internship at CIPET in 2025.',
    ],
  },
  {
    when: '2022 – 2026',
    role: 'B.Des, Industrial Design',
    org: 'Vellore Institute of Technology',
    points: [
      'Four years of product design, visualization and UX/UI.',
    ],
  },
]
