# Content and assets

Everything editable lives in `src/data` and `public/`. Components should not need
to change to update content.

## Editing copy

| Want to change | Edit |
|---|---|
| Name, location, email, phone, socials | `src/data/site.ts` |
| The About statement | `src/data/about.ts` (`statement`, `sub`) |
| The two "Two mediums" cards (words, hover photo, caption), tools | `src/data/about.ts` |
| Roles and history, and the receipt's footer lines (order, total, auth code) | `src/data/experience.ts` |
| Project cards | `src/data/projects.ts` |
| A long-form case study | `src/data/case-studies/<slug>.ts` |
| Records on the shelf | `src/data/music.ts` |
| Hero disciplines line | `src/sections/hero.tsx` |
| A project's 3D action label and colours | `toy` in `src/data/projects.ts` |

## Adding a project

1. Add an entry to the `base` array in `src/data/projects.ts`. Order in this
   array is the order in Selected Work.
2. Drop a cover at `public/projects/<slug>/cover.webp`.
3. If it has a written case study, add `src/data/case-studies/<slug>.ts` and
   export it from `case-studies/index.ts`. It will be attached automatically by
   slug.
4. If it has a deck, export the slides to
   `public/projects/<slug>/slides/01.webp`, `02.webp`, ... and register the count
   in `SLIDE_COUNTS`. Then run `node scripts/gen-slide-dims.mjs` so
   `SlideGallery` knows each slide's real width/height and can reserve the
   right space before it loads (see [`decisions.md`](./decisions.md#d25-slide-decks-carry-their-real-dimensions-so-they-do-not-jump-while-loading)).
   Skipping this just means slides load without a reserved size, it is not a
   build error.
5. If it links out instead of having a study, set `external`.

No component changes are needed for any of this.

**Keep slide files web-weight, not source-weight.** Export each slide as an
individually optimised WebP, not a multi-hundred-megabyte PDF or a raw
screen recording. The existing decks total under 2MB each (largest single
slide is ~420KB); that is the bar. A giant PDF cannot be dropped in as-is,
both because it cannot be processed through this tooling and because
shipping it to a browser would be the opposite of the fast, responsive
loading the deck is designed for.

## Case study shape

`CaseStudy` in `src/types/index.ts` encodes the intended spine, and the
interface is deliberately locked to exactly this. Follow it:

- `hook`, a one-line, three-second read: what it is, the role, the outcome
- `overview`, team / platform / tools (no timeline, see D22)
- `problem`, the real user problem and the stakes, in **one** short paragraph

That is the whole shape. No `contributions` / "my role" field, no `process`, no
`decisions`, no `outcome`, no `reflection`, no timeline. The deck carries the
depth, so the written study is framing only: see
[D18](./decisions.md#d18-the-deck-leads-the-case-study-the-written-story-follows-it),
[D21](./decisions.md#d21-the-written-case-study-is-framing-not-a-second-telling)
and [D22](./decisions.md#d22-no-timeline-no-role-list-the-shape-is-locked).

**Do not add a field back to `CaseStudy` or to the spec row on the page, even
one that feels small (a date, a duration, a role bullet), without the owner
explicitly asking for it.** These were cut on purpose, twice. If new case-study
content shows up that does not fit `hook` / `overview` / `problem`, that is a
signal to ask, not to extend the type.

**Never fabricate metrics.** Honest qualitative outcomes are correct and
preferred over invented numbers.

## Drop-in assets

Placeholders render until the real file exists, so nothing looks broken.

| Path | Fallback if missing |
|---|---|
| `public/resume.pdf` | link opens the homepage |
| `public/about/portrait.webp` | large "IK" monogram, behind the About text |
| `public/projects/<slug>/cover.webp` | composed placeholder card with the title |
| `public/projects/<slug>/slides/NN.webp` | gallery is omitted |
| `public/og.png` | social card has no image |


## Wallpapers, stickers and tool folders

The "Things I like" desk reads `src/data/likes.ts`; the toolkit reads `tools`
in `src/data/about.ts`.

Every sticker, photo and label is used in **one place only**. Before adding one,
search for its file name; before reusing one, find another.

- **Add a matchbox** to the desk: put the label in `public/labels/` and add an
  entry with `kind: 'box'`. `inside` is the picture in its tray; without it the
  box has matches in it.

- **Add a wallpaper**: save a WebP under `public/likes/wallpapers/` and append
  it to `wallpapers`. The first entry is the default.
- **Add a sticker** from a photo with a flat background:
  `python scripts/cutout.py in.jpg public/likes/stickers/name.webp` (needs
  Pillow, numpy, scipy; `--mode rembg` needs rembg for patterned backgrounds;
  `--split` breaks a sheet into pieces; `--crop T,R,B,L` strips screenshot
  chrome first). Then add an entry to `stickers` with its pixel size (`iw`,
  `ih`), display width `w`, resting spot `x`/`y` in percent of the board, tilt
  `r` and drift period.
- **Rebuild the receipt's paper texture**:
  `python scripts/gen-experience-assets.py` (regenerates
  `paper.webp` and `wear.webp` in `public/experience`).
- **Stick something on a section**: cut it with `scripts/cutout.py` (or keep a
  photo whole) into `public/stickers/`, then drop a `<Pinned>` into the section
  with a variant (`cutout`, `polaroid`, `taped`, `pinned`), a position class and
  a tilt. Record it in `resources/README.md`.
- **Add or reassign a tool folder**: cut the icon with
  `python scripts/cutout.py in.jpg public/tools/name.webp --max 320` and point
  the tool's `icon` at it. `line` is the sentence next to its toy, and the toy
  itself is a component in `src/components/toys`, listed in `index.tsx` there.

## Generated assets

`scripts/gen-og.mjs` renders `og.png` and the app icons via `@resvg/resvg-js`.
Run it manually after a brand change; it is not part of `npm run build`. It draws
with the fonts and card image in `scripts/assets`.
`public/sitemap.xml` is written by hand: add a line for each new project page.

## Music data

`src/data/music.ts` holds `{ title, artist, cover }` per track. Covers are
referenced from the Spotify CDN (oEmbed thumbnails, displayed under licence, not
re-hosted). The list is shuffled so identical album art is never adjacent,
including where the shelf loops. A cover that fails to load shows the track name
instead. Playing a record asks Apple's public search for the song
and plays its 30 second clip (`src/lib/clips.ts`), so nothing is hosted here and
nothing is requested until someone presses play. Keep the Apple Music link next
to it. When a clip ends the next record on the shelf goes on. "Play the whole
song" opens Apple's own player, which plays all of it to signed-in subscribers
and a preview to everyone else. A song with no clip offers Spotify instead.
