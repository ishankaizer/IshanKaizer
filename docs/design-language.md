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

A photo studio's neutral grey, near-black ink, and one plum accent (`#6b3a52`
light, `#b9467e` dark). The ground is neutral so that objects, stickers and
project colours carry the colour. See D37 and D38 in
[`decisions.md`](./decisions.md).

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
- `Section`: the standard vertical rhythm (`py-20 sm:py-28 lg:py-32`), with
  optional `band` (recessed background).
- `.prose-measure`: `max-width: 68ch` for reading columns.

Sections that need their own identity (the hero, About) compose their own layout
directly rather than using `SectionHeader`, on purpose. Not every section should
look like the same template.

## Depth

Depth is real or it is absent: 3D objects are lit by one key light from the top
left and cast one soft shadow, and CSS shadows on stickers and paper fall the
same way. There is no background decoration. See
[`3d.md`](./3d.md).
