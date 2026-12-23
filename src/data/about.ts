import type { Philosophy, Tool } from '@/types'

export const about = {
  /** Short, spacious About, in the owner's own voice. */
  statement: 'Here for a good time, not a long time. Unless it’s at YOUR company.',
  sub: 'I just love good design. When I’m not doing that, I’m probably having a beer, playing sports with my friends or just having a good time with good people.',
}

/**
 * The two cards in "Two mediums, one instinct". Hovering a card hides the
 * other card's text and shows this card's `image` in its place.
 */
export const philosophies: Philosophy[] = [
  {
    label: 'On interfaces',
    title: 'Tap',
    text: 'I like watching how people use things and where they get stuck. If I did it right, you won’t even notice it.',
    image: {
      src: '/apart/old-man.webp',
      alt: 'An old man in a suit leaning in very close to a computer monitor',
      width: 900,
      height: 1200,
    },
  },
  {
    label: 'On objects',
    title: 'Touch',
    text: 'I love making real things. You pick one up and you know in a second if it’s good or not.',
    image: {
      src: '/apart/orangutan.webp',
      alt: 'An orangutan sawing a branch with a hand saw',
      width: 460,
      height: 460,
    },
  },
]

/**
 * The toolkit, in order of reach. Each tool owns one of the owner's
 * illustrated folder icons (cut out with `scripts/cutout.py` into /tools), and
 * a small working toy inside it, in components/toys.
 */
export const tools: Tool[] = [
  { label: 'Figma', icon: '/tools/figma.webp', width: 320, height: 266, line: 'Resize the logo. The client has the file open too.' },
  { label: 'Photoshop', icon: '/tools/photoshop.webp', width: 320, height: 265, line: 'Rub him out. There’s an undo, don’t worry.' },
  { label: 'Blender', icon: '/tools/blender.webp', width: 320, height: 266, line: 'The default cube. Turn it around, then sand it down into a ball.' },
  { label: 'Fusion 360', icon: '/tools/fusion-360.webp', width: 320, height: 265, line: 'Draw a shape, pull it out of the page. That’s most of it, honestly.' },
  { label: 'Illustrator', icon: '/tools/illustrator.webp', width: 320, height: 265, line: 'A fish made of four points. Go on, ruin it.' },
  { label: 'After Effects', icon: '/tools/after-effects.webp', width: 320, height: 266, line: 'Same ball, same distance. The curve is what makes it feel good.' },
  { label: 'Premiere', icon: '/tools/premiere.webp', width: 320, height: 265, line: '24 photos of an elephant from 1887. Drag along them and she walks.' },
  { label: 'Python', icon: '/tools/python.webp', width: 320, height: 266, line: 'You can change the yellow bits.' },
  { label: 'CorelDRAW', icon: '/tools/coreldraw.webp', width: 320, height: 266, line: 'Any picture, in as few colours as you can get away with.' },
  { label: 'Claude Code', icon: '/tools/claude-code.webp', width: 320, height: 266, line: 'Not the real one, just a tiny generator. Type a name, get a guy.' },
  { label: 'ChatGPT', icon: '/tools/chatgpt.webp', width: 320, height: 267, line: 'Not the real one either. This one agrees with everything.' },
]
