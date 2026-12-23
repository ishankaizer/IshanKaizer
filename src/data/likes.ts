import type { Sticker, Wallpaper } from '@/types'

/** Cycled in this order; the first is the default and always sits underneath. */
export const wallpapers: Wallpaper[] = [
  { src: '/likes/wallpapers/bliss.webp', label: 'Bliss, with a cow' },
  { src: '/likes/wallpapers/pink-xp-cat.webp', label: 'Pink XP, with a cat' },
  { src: '/likes/wallpapers/bikini-bottom-news.webp', label: 'Bikini Bottom news' },
]

/**
 * What is lying on the desk: die-cut stickers and photos (cut with
 * `scripts/cutout.py`, see docs/content.md) and real matchbox labels wrapped
 * round a box. Some boxes have something `inside`, the rest have matches.
 * `x`/`y` are the resting spot in percent of the board and `w` the desktop
 * width; the section scales them down on small screens. Nothing here is used
 * anywhere else on the site.
 */
export const stickers: Sticker[] = [
  { id: 'box-key', src: '/labels/key.webp', alt: 'A Chavi key matchbox', kind: 'box', iw: 360, ih: 242, w: 142, x: 46.3, y: 0.1, r: -12.5, drift: 7.0, inside: '/stickers/flip-phone.webp' },
  { id: 'succeed-crazy', src: '/stickers/succeed-crazy.webp', alt: 'A man on a laptop: I am going to succeed because I am crazy', kind: 'photo', iw: 560, ih: 542, w: 140, x: 68.1, y: 0.1, r: -8.8, drift: 9.5 },
  { id: 'pack-01', src: '/likes/stickers/pack-01.webp', alt: 'A balloon sticker: I should tell them that I am not afraid to die', kind: 'cutout', iw: 196, ih: 268, w: 92, x: 22.8, y: 0.9, r: -7.6, drift: 7.9 },
  { id: 'box-spider', src: '/labels/spider.webp', alt: 'A Spider matchbox', kind: 'box', iw: 241, ih: 360, w: 104, x: 58.2, y: 1.0, r: -0.5, drift: 5.8, inside: '/likes/stickers/fish-burst.webp' },
  { id: 'frog', src: '/likes/stickers/frog.webp', alt: 'A frog silhouette', kind: 'cutout', iw: 480, ih: 285, w: 132, x: 80.3, y: 2.0, r: -12.8, drift: 6.1 },
  { id: 'box-kangaroo', src: '/labels/kangaroo.webp', alt: 'A Kangaroo matchbox', kind: 'box', iw: 243, ih: 360, w: 104, x: 0.5, y: 2.8, r: -0.4, drift: 8.2 },
  { id: 'money-sign', src: '/stickers/money-sign.webp', alt: 'A man looking at a road sign that says money', kind: 'photo', iw: 560, ih: 551, w: 132, x: 34.5, y: 3.8, r: -5.3, drift: 5.6 },
  { id: 'fish-blue', src: '/likes/stickers/fish-blue.webp', alt: 'A blue crayon fish sticker', kind: 'cutout', iw: 480, ih: 325, w: 130, x: 85.5, y: 5.5, r: 13.3, drift: 7.9 },
  { id: 'box-moon', src: '/labels/moon.webp', alt: 'A Moon matchbox', kind: 'box', iw: 261, ih: 360, w: 104, x: 12.2, y: 6.0, r: 12.0, drift: 9.4 },
  { id: 'pack-08', src: '/likes/stickers/pack-08.webp', alt: 'A poster: moon, tell me if I could send up my heart to you', kind: 'cutout', iw: 178, ih: 246, w: 92, x: 57.2, y: 25.4, r: 12.4, drift: 5.6 },
  { id: 'box-pink-elephant', src: '/labels/pink-elephant.webp', alt: 'A Elephant Brand matchbox', kind: 'box', iw: 360, ih: 226, w: 142, x: 80.2, y: 26.9, r: 6.6, drift: 6.0, inside: '/stickers/blob-cry.webp' },
  { id: 'pack-04', src: '/likes/stickers/pack-04.webp', alt: 'A yellow poster: I bet on losing dogs', kind: 'cutout', iw: 149, ih: 222, w: 92, x: 67.6, y: 27.3, r: -2.2, drift: 9.1 },
  { id: 'pack-05', src: '/likes/stickers/pack-05.webp', alt: 'A cigarette-pack poster: I do not smoke, except for when I am missing you', kind: 'cutout', iw: 159, ih: 234, w: 92, x: 47.1, y: 27.5, r: -12.1, drift: 6.7 },
  { id: 'box-baby', src: '/labels/baby.webp', alt: 'A Baby matchbox', kind: 'box', iw: 230, ih: 360, w: 104, x: 35.7, y: 28.3, r: 11.6, drift: 8.5 },
  { id: 'pack-03', src: '/likes/stickers/pack-03.webp', alt: 'A blue stamp: stay with me and hold my hand', kind: 'cutout', iw: 182, ih: 247, w: 92, x: 85.2, y: 28.5, r: -2.9, drift: 9.5 },
  { id: 'box-tiger', src: '/labels/tiger.webp', alt: 'A Tiger matchbox', kind: 'box', iw: 360, ih: 233, w: 142, x: 2.3, y: 30.0, r: 1.9, drift: 6.3, inside: '/stickers/dog-heart.webp' },
  { id: 'poster', src: '/likes/photos/poster.webp', alt: 'A vintage poster: screw battle, we are getting drunk', kind: 'photo', iw: 342, ih: 480, w: 136, x: 11.6, y: 30.2, r: -8.2, drift: 8.0 },
  { id: 'beer-buddies', src: '/likes/photos/beer-buddies.webp', alt: 'A dog and a cat holding beers on a beach', kind: 'photo', iw: 480, ih: 429, w: 136, x: 23.9, y: 30.9, r: -10.2, drift: 7.0 },
  { id: 'box-elephant-fight', src: '/labels/elephant-fight.webp', alt: 'A Elephant Fight matchbox', kind: 'box', iw: 360, ih: 234, w: 142, x: 13.5, y: 50.8, r: 13.2, drift: 5.9 },
  { id: 'monkey-thinking', src: '/stickers/monkey-thinking.webp', alt: 'A monkey deep in thought', kind: 'photo', iw: 464, ih: 462, w: 128, x: 87.5, y: 51.2, r: 0.3, drift: 6.5 },
  { id: 'box-cycle', src: '/labels/cycle.webp', alt: 'A Simco Cycle matchbox', kind: 'box', iw: 360, ih: 241, w: 142, x: 35.1, y: 52.3, r: 3.4, drift: 6.0, inside: '/stickers/blob-hat.webp' },
  { id: 'pack-09', src: '/likes/stickers/pack-09.webp', alt: 'A red poster: a tall child', kind: 'cutout', iw: 202, ih: 246, w: 92, x: 67.3, y: 52.3, r: 4.5, drift: 7.0 },
  { id: 'baby', src: '/likes/photos/baby.webp', alt: 'A baby captioned im evil ashit bro', kind: 'photo', iw: 480, ih: 475, w: 136, x: 47.9, y: 53.6, r: -4.7, drift: 8.4 },
  { id: 'box-goat-head', src: '/labels/goat-head.webp', alt: 'A Goat Head matchbox', kind: 'box', iw: 245, ih: 360, w: 104, x: 79.0, y: 53.7, r: 2.5, drift: 9.2, inside: '/stickers/frog-glitter.webp' },
  { id: 'fish-lime', src: '/likes/stickers/fish-lime.webp', alt: 'A cutout of a running fish', kind: 'cutout', iw: 449, ih: 329, w: 126, x: 0.9, y: 54.2, r: -11.6, drift: 7.4 },
  { id: 'box-magic-horse', src: '/labels/magic-horse.webp', alt: 'A Magic Horse matchbox', kind: 'box', iw: 360, ih: 234, w: 142, x: 24.5, y: 55.0, r: -4.8, drift: 9.2 },
  { id: 'dragon', src: '/likes/stickers/dragon.webp', alt: 'A blue dragon print', kind: 'cutout', iw: 480, ih: 414, w: 136, x: 56.7, y: 55.6, r: -1.3, drift: 7.0 },
  { id: 'handcuffs', src: '/likes/photos/handcuffs.webp', alt: 'A hand cuffed to a beer mug', kind: 'photo', iw: 480, ih: 480, w: 136, x: 86.3, y: 69.6, r: -11.5, drift: 6.0 },
  { id: 'box-umbrella', src: '/labels/umbrella.webp', alt: 'A Kudai umbrella matchbox', kind: 'box', iw: 230, ih: 360, w: 104, x: 78.8, y: 69.9, r: -7.0, drift: 5.7 },
  { id: 'dolphins-key-to-life', src: '/stickers/dolphins-key-to-life.webp', alt: 'Two dolphins and a rainbow: the key to life is gaslighting yourself', kind: 'photo', iw: 560, ih: 544, w: 140, x: 58.1, y: 70.1, r: -10.2, drift: 8.3 },
  { id: 'box-rhino', src: '/labels/rhino.webp', alt: 'A Kanda rhino matchbox', kind: 'box', iw: 360, ih: 250, w: 142, x: 47.9, y: 71.4, r: 13.6, drift: 8.6 },
  { id: 'tiger', src: '/likes/stickers/tiger.webp', alt: 'A fat tiger', kind: 'cutout', iw: 480, ih: 404, w: 136, x: 22.9, y: 73.0, r: 3.1, drift: 8.8 },
  { id: 'pack-07', src: '/likes/stickers/pack-07.webp', alt: 'A yellow star: my body is made of crushed little stars', kind: 'cutout', iw: 342, ih: 273, w: 92, x: 33.9, y: 73.8, r: 4.3, drift: 8.0 },
  { id: 'box-penguin', src: '/labels/penguin.webp', alt: 'A Penguin matchbox', kind: 'box', iw: 244, ih: 360, w: 104, x: 68.6, y: 74.4, r: 3.6, drift: 7.7, inside: '/likes/stickers/worm-01.webp' },
  { id: 'deer-blessin', src: '/stickers/deer-blessin.webp', alt: 'A deer in roses: do not be stressin, life is a blessin', kind: 'photo', iw: 560, ih: 557, w: 132, x: 3.5, y: 79.6, r: -5.3, drift: 5.6 },
]
