# Design language: "The Working Drawing"

## The idea

A portfolio that refuses to hide how anything is made. Every project, whether a
stretcher, an app, a brand, or a script, is documented in the same language: its
grid, its parts, its dimensions, and the maker's hand. The recurring act is
**assembly**: rough parts resolving into precise form.

It exists to express a multidisciplinary mind. Industrial design, product, UX/UI,
visualization, branding, and frontend are presented as one act of construction
rather than as separate skill silos.

## The governing rule: philosophy over motif

**This is the most important rule in the language, and the easiest to break.**

The Working Drawing must not degrade into "make everything look like an
engineering drawing". Drafting devices (title blocks, dimension lines, leader
lines, coordinates, revision marks, part numbers, visible grids, bills of
materials) may appear **only where they measure or explain something real**. If a
device exists purely to reinforce the theme, remove it.

Practical tests:

- The grid **organises silently**. It does not constantly reveal itself.
- Projects are the heroes. The philosophy reveals how work was made; it is not
  the work.
- Question any device that appears more than two or three times.
- The result should feel **inevitable, not themed**. The least obvious system wins.
- When in doubt, remove.
- Drafting notation earns its place mainly **inside case studies**, annotating
  real project imagery. The homepage, hero, nav, and about carry the philosophy
  only through composition, confident type, restraint, honest copy, the material
  palette, and the assembly motion.

## Audience and priorities

The site is judged by **hiring managers, not designers**. Benchmarks are drawn
from award-winning craft, but the goal is not to impress designers with
animation.

Ordering principle when values conflict:

1. Professionalism beats looking cool. Every time.
2. Timeless beats trendy.
3. Usability is never traded for a trend.
4. Every decision should increase hiring conversion.

## Materials (colour)

The page is one run of printed sheets (D48). The hero is neutral grey paper, the
projects keep their own colours, and every section after that is a flat ink taken
from old matchbox labels: rose, yolk, pool, mango, leaf, sky, chilli. They are
set with `data-tone` on a `.sheet`; the values, light and dark, are in
`src/index.css`. The same paper grain (`public/print/ink.webp`) shows through all
of them and each hands over to the next through a halftone. Near-black ink and
one plum accent (`#6b3a52` light, `#b9467e` dark) stay the same throughout.
Anything you fill in or read closely sits on a `.leaflet`, a slip of label paper.

Tokens are defined in `src/index.css` on `:root` and `.dark`. The **token API is
stable** (`--paper`, `--ink`, `--brand`, ...) so components keep working when the
material changes. Change the values, not the names.

| Token | Role |
|---|---|
| `--paper`, `--paper-2` | background, recessed background |
| `--ink`, `--ink-soft`, `--ink-mute` | primary text, secondary, tertiary |
| `--hairline` | borders and rules |
| `--brand`, `--brand-strong`, `--brand-tint` | the single plum accent |

Two consumers are layered on top:

1. **shadcn semantic tokens** (`--background`, `--primary`, `--border`, ...) are
   aliased to the material tokens, so every shadcn primitive inherits the brand
   in both themes automatically.
2. **`@theme inline` aliases** expose Tailwind utilities: `text-ink`, `bg-paper`,
   `text-brand`, `border-hairline`, `text-ink-mute`, and so on.

Prefer the material utilities (`text-ink`) in app code. They are the vocabulary.

### Contrast

`--ink-mute` and `--brand-strong` are chosen to meet WCAG AA on paper. If you
retune colours, preserve that. `--brand-strong` exists specifically for small
text and links, where `--brand` alone would not pass.

## Typography

One family, **Anek Latin**, in two widths:

- `.display`: 125% wide, weight 800, tight leading. Headings and the name.
- `.title`: 112% wide, weight 700. Smaller titles.
- Everything else: normal width.

Two more faces exist for objects only. `font-receipt` (B612 Mono) is for printed
things, `font-hand` (Patrick Hand) for handwritten things. Neither is used for
interface text.

Do not add: labels above headings, section numbers, all caps labels, italic or
coloured accent words, middle dots between words. See
[D38](./decisions.md#d38-one-typeface-no-template-chrome-a-neutral-grey-ground).

Fonts are self hosted through Fontsource and imported in `src/main.tsx`. Do not
add a third party font request.

## Layout

- `Container`: `max-w-[1180px]` with responsive padding. The standard page gutter.
- `Section`: the standard vertical rhythm (`py-20 sm:py-28 lg:py-32`) and the
  `tone` it is printed in.
- `.prose-measure`: `max-width: 68ch` for reading columns.

Sections that need their own identity (the hero, About) compose their own layout
directly rather than using `SectionHeader`, on purpose. Not every section should
look like the same template.

## Depth

Depth is real or it is absent: 3D objects are lit by one key light from the top
left and cast one soft shadow, and CSS shadows on stickers and paper fall the
same way. See [`3d.md`](./3d.md).

One thing runs behind everything: a very long quilted dog (`src/components/dog`).
His back end is in About, his head is in the footer. He is what ties the sections
together, so nothing else decorates the background. He never runs under words.
