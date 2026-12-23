# Decisions

Enduring decisions and the reasoning behind them. Includes paths that were tried
and rejected, so they are not re-litigated.

---

## D1. The design language is "The Working Drawing", and it is locked

An earlier version read as generic and templated. The diagnosis was that it had
copied the surface tics of reference sites without a central idea, and that
"safe" was itself the tell.

The committed idea is a portfolio that refuses to hide how anything is made.
Full detail in [`design-language.md`](./design-language.md).

**Corollary, and the rule most often broken:** philosophy over motif. Drafting
devices appear only where they measure something real. A previous iteration
over-applied the motif (grids, title blocks, sheet numbers, bills of materials on
the hero) and had to be pulled back.

**Rejected:** bedroom/CRT maximalism, editorial serif, literal blueprint,
Y2K/cluttercore. These were explored as an idea bank; they are not the voice.

## D2. Optimise for hiring managers, not designers

The site is judged in 30 to 60 seconds by someone deciding whether to interview.
When "looks cool" conflicts with professionalism, professionalism wins. Timeless
over trendy. Never trade usability for a trend.

This is why the loud, maximalist concepts were demoted and why animation is
restrained.

## D3. No em dashes, enforced in the build

The owner considers the em dash an AI tell. Rather than rely on discipline, the
build fails: `scripts/check-no-emdash.mjs` runs before `tsc`. It scans `src/`
plus `index.html`, `README.md`, `scripts/gen-og.mjs`, `public/site.webmanifest`.

## D4. Serif is retired, and `--font-serif` is aliased to Archivo (superseded by D37)

The language forbids serif garnish. Rather than remove every `font-serif` usage
at once, `--font-serif` points at Archivo, so a stray usage degrades to Archivo
italic instead of a system serif. Two voices only: Archivo (hand) and IBM Plex
Mono (machine).

**Rejected:** Space Grotesk. A swap of the display face to Space Grotesk using a
tighter, medium-weight recipe (borrowed from a reference site) was tried and
rejected outright. The Archivo setting is the intended look. Do not re-propose a
display face change without an explicit request.

As of D37 the owner explicitly requested a display face and accent change, so
the "do not re-propose" guardrail above no longer applies to that specific,
requested change. It still applies to unrequested swaps.

## D5. Content lives in `src/data`

Copy, projects, experience, and case studies are static TypeScript. No CMS. Edits
happen in one place and components stay presentational.

## D6. A project's shape is derived from its data, not flagged

`projects.ts` composes `study` and `slides` onto card metadata. The case study
page branches on what exists: a written study, a deck only, or an external link.
Adding a project means adding data, not code.

## D7. Token API is stable; only materials change

Components address `--ink`, `--paper`, `--brand`. The palette has been re-skinned
without touching components because the names never moved. shadcn semantic tokens
are aliased onto the same materials so primitives inherit the brand for free.

Keep this contract. Change values, not names.

## D8. Motion must never be able to hide content

Learned from real bugs, twice:

1. A Framer Motion preloader drove its exit with rAF. When the frames did not
   advance, the overlay stayed at `transform: none` and **covered the entire
   site permanently**. Fix: CSS transition for the movement plus a hard
   `setTimeout` that unmounts the overlay regardless of animation callbacks.
2. Entrance keyframes using `animation-fill-mode: both` can hold an element at
   its hidden `from` state if the animation never completes. Fix: `backwards`,
   so the resting state is the natural visible one.

Generalised into the rules in [`animation.md`](./animation.md#robustness-rules):
default to visible, resolve on a timer, prefer compositor-driven CSS for anything
that gates visibility.

## D9. Scroll reveals trigger on entry, not early

A scroll reveal was once given a 200px positive `rootMargin` (to fix elements
getting stuck invisible during fast scrolling). The side effect was worse: every
element revealed before it entered the viewport, so the animation was never seen
and the site "felt like a PDF".

Current setting: `{ once: true, amount: 0.2 }`. Reveal when a fifth of the
element is actually visible.

## D10. Reduced motion fades, it does not freeze

The global CSS rule collapses durations to `0.01ms`, which alone would make the
site fully static for those users. `Reveal` and `Assemble` therefore keep an
**opacity fade** under reduced motion and drop only transforms, parallax, and
blur. Opacity is safe for vestibular sensitivity; movement is not.

## D11. The intro plays once per session, and only on the homepage

**The name-slot FLIP described here is superseded by D33**; the session gate and
the homepage-only rule still stand.

`sessionStorage.introPlayed` gates it. A returning visitor is not forced through
it again; a new tab replays it. It lives inside `Hero`, so landing directly on a
case study correctly has no intro.

**Decided:** the name animates as one line that slots apart into the two-line
hero, via per-word FLIP. Reflowing a single text node from one line to two mid
transition is janky; animating two words to measured positions is smooth and
lands exact.

**Superseded:** the earlier standalone `Preloader` component (a centred name
panel that swiped up). It is replaced by the hero intro and is now dead code, see
[`known-gaps.md`](./known-gaps.md).

## D12. Selected Work sits directly after the hero; About follows it

**Reversed.** The order was originally Hero, About, then interludes, then
Selected Work, on the reasoning that the project count is small so the site
should lead with the person. That was flipped in two steps: Selected Work moved
ahead of About, then the terms-banner marquee (the discipline strip: Industrial
Design, Product Design, UI/UX, and so on) moved from between About and Selected
Work to sit immediately after the hero instead. Current order is Hero,
**TermsBanner**, **Selected Work**, About, Music, Experience, Apart, Skills,
Contact (`pages/home.tsx`). A recruiter now reaches the work immediately, before
any prose about who made it.

`SelectedWork`'s `SectionHeader` carries `index="01"` and About's inline eyebrow
(hardcoded in `about.tsx`, not a `SectionHeader` prop) was updated to `02` to
match, since the numbers must reflect real order. Experience/Apart/Skills/Contact
stayed `03`-`06`: their order relative to each other, and to About, never
changed. The terms banner itself carries no visible index (it is `aria-hidden`
and decorative), so moving it required no renumbering.

About is deliberately short: one large statement plus one supporting line, with a
lot of air, and the portrait behind the text rather than beside it. A long
self-selling essay was explicitly cut. That reasoning is unaffected by the reorder.

## D13. Deck images are shown with zero gap, at the page's own width

Project decks were authored to be read as continuous slides. `SlideGallery`
stacks them with no gap, no border, and no rounding.

The slides are **not** 16:9 presentation slides. They are near-square designed
page sections (Park IT's are 1500x1558) that read as one continuous document:
slide 01 is a hero plus an "About" block, slide 05 is a "Research" block
carrying the real figures. **This is why they must not be chopped into a
carousel or a thumbnail grid**; doing so would cut a designed page apart.

The deck spans the full viewport width, edge to edge, not a narrower reading
column and not even the page's own `Container`. It is the work, so nothing sets
it smaller than the browser window. See D23 for how it went from
`Container`-width to true full-bleed.

## D14. Static social tags in `index.html`

The site is client rendered, so scrapers get no JS. Open Graph, Twitter, and
JSON-LD are written statically into `index.html`; the `Seo` component handles
per-route titles for humans only.

## D15. Theme is set before paint by an inline script

A React-owned theme would flash the wrong palette on load. The inline script in
`index.html` sets the `dark` class from `localStorage` or
`prefers-color-scheme` before first paint, and `ThemeProvider` adopts whatever it
finds. Do not move this into React.

## D16. Selected Work is a hover-reveal index, not a card grid

**Superseded by D40.**

The 2-up card grid was replaced. The diagnosis was scale, not styling: the hero
name was set up to 96px while project titles sat at 24 to 30px and covers were
half-width 4:3 thumbnails. The site rendered the person three times louder than
the work, contradicting the language's own rule that **projects are the heroes**.

Now every project is a full-width row: index, title at `clamp(2rem, 7vw, 6rem)`
(topping out at the hero's own max, never louder), and a mono meta row. On a fine
pointer the cover rides the cursor and the hovered row alone stays lit.

**The known trade-off:** a hover-reveal list hides imagery behind an interaction.
This was chosen deliberately, with a required mitigation: on coarse pointers and
under reduced motion the covers render **inline** instead
(`hoverMode = fine && !reduce` in `work-index.tsx`). Titles and metadata are
visible in every mode. Do not remove the inline fallback; without it the work is
unreachable on touch, which would breach D2.

**Superseded:** `WorkCard` is deleted, not merely unused.

## D17. The case-study title outscales the homepage hero

The case-study `h1` was `text-4xl sm:text-6xl` (36 to 60px), smaller than the
hero. A project's own page should be led by the project, so `.cs-title` is now
`clamp(2.5rem, 9vw, 7.5rem)`. This is the one place the work is deliberately set
larger than the name.

## D18. The deck leads the case study; the written story follows it

Measured on Park IT, the old order put the deck **7.7 screens down a 23.5 screen
page**, with the deck itself accounting for 14.5 of those screens. A recruiter
had to scroll seven screens of prose before seeing any actual work.

The deck is already a complete, designed case study with its own narrative and
figures (see D13). The written study restates the same beats: its process
headings are "Research", "Insight" and "Design", which is exactly what slides 01
to 05 already show, and better. Park IT's `outcome.stats` is even empty while the
deck carries the real numbers.

So `SlideGallery` now renders **directly after the header, cover and spec row**,
and the written study sits below it as optional depth. The deck's first slide is
`loading="eager"` because it is now near the top; lazy loading it made it pop in.

Time to first real work: **7.7 screens to 1.7**.

The page got *longer* (23.5 to 26.5 screens), because widening the deck makes
each near-square slide taller. That was accepted knowingly: scrolling the deck is
a recruiter looking at the work, whereas scrolling preamble to reach it is not.
Length was never the problem; order was.

**Now done (see D21):** the written study genuinely duplicated the deck, and it
has since been cut back to framing only.

## D19. The toolkit is a type specimen, not a card grid

**Superseded by D31.** Kept for the reasoning and the rejected paths.

The 3-column grid of abbr-chip cards was replaced with five capability lines
(Interface, Form & CAD, Image & Print, Motion, Automation), each a flowing
baseline of tool names set in Archivo black. **Scale encodes reach**: how
central a tool is to the practice, declared as `scale: 'lg' | 'md' | 'sm'` in
`toolGroups` (`data/about.ts`), because it is a measurement, not styling. The
section copy states the encoding outright so it reads as information, not as a
private conceit.

Constraints that shaped it:

- Tool names cap at `clamp(2.5rem, 5.5vw, 4.5rem)`, **below** the work index's
  6rem: instruments never outrank the work they produce (extends D16's scale
  hierarchy).
- Rows carry no index numbers. They were tried and cut: stacked under the "05
  Toolkit" header they were a second numbering system doing nothing real,
  unlike work-index numbers which identify projects.
- Rows enter via `Assemble` from alternating sides, the signature motion, one
  idea per row.
- Capability labels sit as mono margin notes (right on desktop, above on
  mobile), naming what the tools serve so a hiring manager scans five
  capability words rather than nine app names.

**Rejected:** vendor logo walls (nine foreign brand voices in a one-accent
site), skill bars and radar charts (self-ratings that hiring managers
distrust), a third marquee (device already used twice), periodic-table tiles
(still boxes). The `abbr` field died with the cards and was removed from the
`Tool` type.

**Extended with the exploded view.** Prompted by a reference site that staged
tools as 3D keycaps in a lit scene, the principle taken (tools as objects in one
atmospheric moment, never the skin) was translated into the site's own language:
on desktop the specimen opens **exploded**. The names lie strewn across the sheet
over the faint `.draft-grid`, and scroll scrubs each part into its seat in
sequence. Assembly, the language's recurring act, performed live.

**Retuned after the first pass read as confetti.** Three faults were measured
and fixed:

- **Poses were random-facing.** The old `SCATTER` flung parts across a 500px X
  span from unrelated directions. An exploded drawing separates along a coherent
  axis, so poses are now *derived* (`openPose`): each row stands off to one side,
  alternating down the page, and its own parts fan along the row's baseline. X
  span cut to ~240px, lift kept positive and small.
- **Timing overlapped.** Concurrency is span / stagger; the old 0.42 span on a
  0.055 stagger put eight of nine parts in flight at once. Now `SPAN = 0.2` over
  a derived stagger keeps ~3 moving at a time (a wave the eye follows) and lands
  the last part at 0.75, so the finished specimen holds a quarter-scrub before
  release. The scroll offset was also fixed to `['start start', 'end end']` so
  progress maps exactly onto the pinned stretch.
- **The grid fade misbehaved.** Driving grid opacity off `scrollYProgress` made
  framer render it non-monotonically (it dipped, then visibly reappeared near
  the end; framer never wrote the inline value, and computed opacity swung
  0.7 to 0.11 to 0.35). It is now a **constant faint grid** (`opacity-40`, plain
  div, no motion value): a drafting sheet's grid does not fade, and this removes
  the bug and a whole scroll-linked value.

Robustness reasoning, in the spirit of D8:

- The **resting layout is the natural flow layout**; the open pose is pure
  transform driven by scroll position (`useScroll` + `useTransform`, no rAF loop
  of our own, no entrance triggers). With JS dead the section is simply the
  assembled specimen. If rAF ever stalls, parts rest posed but fully visible and
  legible. Opacity of content never animates, so nothing can be hidden.
- Capability labels were briefly wired to fade in at 72% progress and cut in
  review: that hid real content behind an interaction (rule 1). They print on
  the sheet from the start.
- **Small screens (max-width 640px) and reduced motion get the static
  assembled specimen**, no stage, no scrub. At 375px wide the open pose clipped
  names mid-word at the viewport edge, which reads as broken, not composed. D2:
  usability is never traded for a trend.
- The stage is 190vh with a sticky viewport, roughly one screen of dwell. The
  grid layer is `aria-hidden` and decorative.

## D20. The light band: a cursor-lit 3D interlude

**Superseded by D30.** The band and `light-object.tsx` were removed.

Prompted by a Spline community scene (a form in darkness, revealed by a
cursor-light with edge glow). The owner wanted "something beautiful in the
background, hidden by darkness, lit by my cursor."

The principle was taken, the skin was not (D1, D3-of-CLAUDE rule 3). A pitch-dark
cursor-lit scene fights the whole site: warm draft paper, dark text, one accent.
Dropped behind the live site it would either be hidden by the paper content or
destroy legibility. So it lives in **one dedicated full-bleed dark section**
(`sections/light-band.tsx`), placed just before Contact as a quiet crescendo.
The rest of the site stays paper; this band is dark in both themes on purpose.

Choices:

- **Native raw WebGL, not Spline.** Spline means its runtime plus a scene from
  its CDN: heavy, external, off-palette, against the site's self-hosting and
  fast-load-for-recruiters priorities. `light-object.tsx` raymarches a rounded
  graphite box in a single fragment shader, **zero new dependencies**. The glow
  reads `--brand` at runtime, so the edge light is the site's own red pencil,
  not a foreign colour.
- **It states something real.** The caption ("a form only shows itself when
  light finds its edges") is an industrial-design truth the object performs, so
  the section is a statement about the owner's discipline, not decoration. That
  is the governing rule: devices earn their place by measuring something real.

Robustness (D8 and the animation rules):

- No page content sits behind the canvas, so it can never hide anything. The
  caption is a separate always-visible layer.
- The rAF loop **pauses off-screen** (IntersectionObserver) and **falls back to
  a static dark gradient panel** if WebGL is missing or the context is lost.
- **Reduced motion**: no rotation, no auto-orbit, instant (unsmoothed) cursor
  tracking; it settles to one frame and stops, but a pointer event restarts it
  (cursor lighting is user-driven, not vestibular, motion).
- **Coarse pointers** (no hover) get a slow auto-orbit light so the form still
  breathes and reveals itself, rather than sitting as a dead black rectangle.
- DPR capped at 1.6 and raymarch steps bounded, so the per-pixel shader stays
  cheap on a full-width band.
- Unnumbered, like the other interludes, so the 01 to 06 index is undisturbed.

## D21. The written case study is framing, not a second telling

D18 moved the deck above the prose but left the prose intact. It was still
roughly 750 words per project of process sections, trade-off cards, outcome and
reflection, restating what slides 01 to 05 already show, and better.

Nobody reads it. A hiring manager scanning for 30 to 60 seconds wants to know
what the thing is, why it needed solving, and what Ishan actually did. Then they
want to look at the work.

So `CaseStudy` was cut to four fields: `hook`, `overview`, `problem` (one
paragraph) and `contributions` (three lines). `process`, `decisions`, `outcome`
and `reflection` were removed from the type, the data and the page. Around 90%
of the written body is gone.

The page is now: title, hook, cover, spec row, **deck**, one problem paragraph,
three role lines, prev/next, CTA.

What was given up, knowingly: the trade-off cards were the strongest signal of
seniority in the prose. The bet is that the deck demonstrates the same judgment
by showing the work, and that a conversation is the right place for the rest,
which is what the closing CTA already asks for.

**If this is ever reversed,** the removed shape is in git history and
`CaseMediaFrame` and `CountUp` still exist unused (see
[`known-gaps.md`](./known-gaps.md)).

## D22. No timeline, no role list: the shape is locked

Following D21, the timeline (e.g. "12 weeks · 2023") and the "My role"
contributions list were cut too. The spec row is now Role / Platform / Tools,
and the written body is hook plus a single problem paragraph. Nothing else.

This is now treated as a **locked interface**, not a snapshot of current
content: `CaseStudy` in `src/types/index.ts` carries a comment saying so.
`process`, `decisions`, `outcome`, `reflection` and `contributions` were
removed once already (D21); a timeline field existed from the start and was
removed here. The pattern of "add one more field, it's just one more block" is
exactly how the page got long enough to need D18 and D21 in the first place.

**Do not re-add a field to `CaseStudy`, or a new stat to the spec row, without
an explicit request.** If it doesn't fit hook / overview (team, platform,
tools) / one problem paragraph, it belongs in conversation or on a slide, not
back on this page.

## D23. The deck is full-bleed: viewport edge to viewport edge

D13 set the deck to the page's `Container` width (~1084px on a wide screen),
wider than the reading column but still inset with air on both sides. The
owner asked for the deck to feel immersive: the slides should run from the
left edge of the screen to the right edge, with nothing framing them.

`SlideGallery` now renders its eyebrow/heading inside `Container` as before,
but the slide stack itself sits outside it in a `relative left-1/2 w-screen
-translate-x-1/2` wrapper, the standard full-bleed-inside-a-centred-layout
trick. `w-screen` can be a few pixels wider than the visible viewport when a
vertical scrollbar is present; `overflow-x: hidden` on `html`/`body` (already
in place, see the mobile-horizontal-scroll fix in the commit history) absorbs
that instead of producing a scrollbar. Verified with no horizontal scroll at
1280px, 1036px and 390px viewport widths.

This applies everywhere `SlideGallery` is used: written case studies and the
deck-only pages (Miscellaneous). The cover image above the deck, and the rest
of the page, stay inside `Container`, only the deck itself breaks out.

## D24. No dates on individual projects

Following D21/D22 (which cut the case study's timeline), the project `year`
field was removed too. It showed as "· 2024" next to the discipline badges on
every case study header. The owner's call: it doesn't help, it only dates the
portfolio itself as time passes.

`year` is removed from the `Project` type entirely, not just hidden from the
page, so it can't quietly come back through a data entry. The type carries a
comment saying so. Order on the homepage's Selected Work grid was never driven
by `year` (it's array order in `projects.ts`), so removing it changes nothing
structural.

**Do not add a date, year, or timeline back to `Project` or `CaseStudy`
without an explicit request.** This is the third time a date-shaped field has
been cut (D22's timeline, this one); treat "should this show a date" as
answered.

## D25. Slide decks carry their real dimensions, so they do not jump while loading

The owner asked that heavy project decks "load and are very responsive." The
decks were already lightweight (largest deck today is under 2MB total,
largest single slide ~420KB, all lazy loaded past the first slide), but every
`<img>` had no `width`/`height`, so the browser could not reserve its layout
space before the file arrived. On a slow connection or a heavier deck, that
shows up as the page jumping as each slide pops in.

`scripts/gen-slide-dims.mjs` reads the real width/height out of each
`public/projects/<slug>/slides/*.webp` (parsing the WebP header directly, no
dependency) and writes `src/data/slide-dims.ts`. `SlideGallery` looks up a
project's slug there and sets `width`/`height` on each slide image, so the
browser's built-in `aspect-ratio` from those attributes reserves the correct
space immediately, before the image decodes. The first slide also gets
`fetchPriority="high"` since it is the thing a visitor sees first.

This is generated data, not hand-maintained: re-run the script after adding or
replacing slides (see [`content.md`](./content.md#adding-a-project)). Missing
an entry degrades gracefully, the slide just renders without a reserved size,
it does not break the build.

**On the 227MB Materia PDF the owner tried to hand over:** it could not be
pulled through the Drive connector (base64-encoding a file that size into a
tool response is not viable) and, more importantly, it should not be shipped
to the browser as-is regardless of how it arrives. It needs to become
individually exported, web-weight slide images first, the same as every other
project's deck. See [`content.md`](./content.md#adding-a-project) for the
weight bar to hit.

## D26. Selected Work order, set directly by the owner

The `base` array order in `src/data/projects.ts` is the Selected Work order
(see D6). It had drifted to roughly the order projects were added rather than
a considered sequence.

An assistant-proposed order (Materia leading, reasoned by completeness and
range) was tried first and then overridden by the owner with the order he
actually wanted. **Current, final order:**

1. Park IT
2. WellBell
3. Soul AI
4. Materia
5. Levelstretch
6. Binkli
7. Miscellaneous

This is the owner's explicit call, not derived from a rubric. **Do not
re-derive or "improve" this order from project completeness, recency, or any
other heuristic.** If it ever needs to change, ask, or wait to be told the new
sequence, the way it was given here.

## D27. No job-seeking language anywhere on the site

The owner asked for every "looking for a product/UX role" style mention
removed, especially the job-title framing on the site's own name. This was
spread across more places than expected:

- `site.role` (`'Product · UX/UI · Industrial Designer'`) and
  `site.availability` (`'Open to product & UX design roles for 2026'`) in
  `src/data/site.ts`, both removed from the type entirely, not just unused.
- The default document `<title>` (`Seo` component, used on the homepage)
  used `site.role` to build `"Ishan Kaizer · Product & UX Designer"`. Now
  just `site.name`.
- `index.html`'s static `<title>`, meta description, OG/Twitter title and
  description, `og:image:alt`, and the JSON-LD `Person.jobTitle` field all
  independently hardcoded a "Product & UX Designer" style title. All
  simplified to the name alone, or to `site.intro` for description-shaped
  fields. `jobTitle` was removed from the JSON-LD entirely, not reworded.
- The generated OG share-card image (`scripts/gen-og.mjs` renders
  `public/og.png`) had the same line baked into the SVG as literal text.
  Removed and the layout tightened; regenerate with `node scripts/gen-og.mjs`
  if this file is ever hand-edited again.
- The footer's eyebrow line above "Let's build something worth shipping"
  rendered `site.availability` directly. Removed along with the data field.
- The Contact section (`src/sections/contact.tsx`) had two independent
  instances: the `SectionHeader` description ("Open to product and UX design
  roles for 2026...") and a card titled "Two disciplines, one hire". Reworded
  to drop the role-seeking framing while keeping the pitch (why hire him,
  without the word landing as a job-board headline): title is now "Two
  disciplines, one person", description drops the first sentence entirely.

**Do not reintroduce a "seeking X role" or job-title-style line anywhere,
including generated assets (OG image, favicons) and structured data
(JSON-LD).** If the site needs to signal availability again, ask the owner
for the exact wording rather than defaulting to resume language.

## D28. Miscellaneous deck: closing collage + thank-you slide

Following the owner's direction: slide 11 (previously the deck's last slide)
was replaced with a dense photo-collage "wall of everything" image (source
file the owner dropped in as `118.png`, 1920x11688 natively), and a new
slide 12 was appended, a "Thank You" closing slide (source `119.png`).
`SLIDE_COUNTS.miscellaneous` is now 12.

The collage slide is a deliberate exception to the deck weight bar in
[`content.md`](./content.md#adding-a-project) (largest slide elsewhere on the
site is ~420KB): it's ~934KB even resized to 1200px wide and compressed to
webp quality 70, because it's dozens of distinct photographic sub-images
stacked into one ~9000px-tall canvas, not a single UI screen. Pushing quality
or width down further stopped meaningfully reducing size well before it
looked acceptable, so this was accepted as the cost of shipping the actual
asset the owner wanted, not a mistake to "fix" later.

## D29. Contact and footer are one postcard section

Following the owner's direction: the Contact section (`sections/contact.tsx`,
with its "why me" cards and reach card) and the old footer (tagline, socials,
copyright, back to top, and the oversized "Kaizer" signature) were replaced by
a single `Footer` that is also the `#contact` target. It lives in `RootLayout`,
so every page ends on it; the `06` index is shown only on the homepage, where
the number reflects real section order.

The section is built around a real object: a scanned postcard the owner made,
front (a photograph) and back (handwritten "Contact me", the email, "You,
wherever you are"). The source PNG (`736x934`, no larger master exists; the PSD
is the same size) is split into `public/contact/postcard-front.webp` and
`postcard-back.webp` as **lossless** WebP with the scanned edge kept
transparent, and each card is laid out at or below its native width so nothing
is upscaled. The cards are never dimmed, blurred, or tinted: entrance is a
transform-only slide (no opacity), the shadow is a `drop-shadow` that follows
the torn edge, and hover straightens the slight tilt and lifts the card.

Kept from the old footer: the tagline, the social links with handles, the
copyright line, and back to top. Kept from the old contact section: the real
`mailto` link, the Email me CTA, and Copy email, because the email inside the
image is not selectable. Dropped on purpose: the "why me" cards and the
"Kaizer" signature. The case-study CTA now links to `#contact` in-page rather
than to `/#contact`, since the section is on the same page.

## D30. Things I like: a draggable sticker desk replaces the light band

Following the owner's direction: the cursor-lit WebGL cube (D20) was scrapped
and its slot became a full section about what the owner likes, numbered 06
(Contact moved to 07). `sections/likes.tsx` is a full-bleed desk: a wallpaper
the visitor can cycle (three for now, the "Bliss with a cow" image is the
default and always sits underneath the others, so switching never blanks the
band), and a pile of die-cut stickers and photos the visitor can drag around.
There is deliberately almost no copy: a paper note with the title and "drag
the stickers around", and the wallpaper switcher.

Assets came in as JPEGs with flat backgrounds. `scripts/cutout.py` floods the
border colour out (so enclosed light areas inside a sticker survive, like a
real die-cut), de-fringes the edge, trims, and writes a 480px WebP; `--mode
rembg` handles patterned or low-contrast backgrounds; `--split` breaks a sheet
into pieces (the sticker sheet became seven stickers, the worms five). The four
photographs were dropped in as-is with a print border. Sticker widths, resting
positions, tilt and drift period live in `data/likes.ts`, generated once from a
seeded jittered grid and then hand-editable.

Robustness: stickers rest at their data position with no entrance fade; drift
and drag are transform-only; the wallpapers stack so the section always has a
full image behind it. Sizes scale down on small screens so enough wallpaper
stays exposed to scroll past the section on a phone.

## D31. The toolkit is a row of folders

Following the owner's direction: the exploded type specimen (D19) had too much
text and too much scrolling. It was replaced by eleven of the owner's
illustrated folder icons (cut out with `scripts/cutout.py` into `/tools`), one
per tool, laid out as a centred wrapping row with only the tool name as a mono
file label underneath. The 190vh scroll pin, the capability group labels, the
per-tool notes and the section description were all cut. Order still encodes
reach; the `scale` and `note` fields were removed from `Tool` along with
`ToolGroup`.

Which folder belongs to which tool is an owner's call and lives in
`data/about.ts`. The first pass used the obvious cues (orange folder for
Blender, green for ChatGPT, the caterpillar for Python, the patchwork for
Figma, the pixel "Fragile" for Photoshop, the running dogs for Premiere, the
starry horse for After Effects, the monkey for Claude Code); reassign by
editing the `icon` paths, no component change needed.

## D32. The playful pass: voice, hover-swap cards, and less chrome on the desk

Following the owner's direction after seeing D29 to D31 live:

- **About speaks in his voice.** "I make things you touch, and things you
  tap" was called generic. The statement and sub are now his own lines
  ("Here for a good time, not a long time. Unless it's at your company." and
  "Living life one beer at a time"). This is the owner's chosen register for
  the About, not resume language, and does not conflict with D27.
- **Two mediums (04) is a hover swap.** Two cards, "Tap" (interfaces) and
  "Touch" (objects). Hovering one keeps its words and turns the *other* card
  into a photo of the owner at that medium (old man glued to a monitor, an
  orangutan with a saw), with a mono caption. The photo is an overlay that only
  exists while a pointer is over the sibling, so text is always the resting
  state (D8); touch taps toggle. The hobbies pill row was dropped from this
  section because section 06 now covers it.
- **Toolkit** is titled "Folders I live in" (the icons are folders), with
  wider gaps and bigger file labels.
- **Things I like** no longer floats its title in a box on the wallpaper. The
  header and the wallpaper switcher sit on the paper above the board like
  every other section; the board carries only wallpaper and stickers.
- **Contact** is titled "Need me? Here's where to find me." The postcards get
  a 1440px sheet of their own (so they sit near native size) and overlap on
  desktop like a pile, and the back card is a `mailto:` link with a mono hint.

## D33. The intro is the wrong portfolio being thrown away

Following the owner's direction: the name-slot FLIP intro (D11) is replaced.
On first visit per session the owner's old maximalist "PORTFOLIO" collage
(`public/intro/portfolio-v1.webp`, 1920px, ~260KB, preloaded from
`index.html`) opens on a dark scanlined screen with a mono caption
`opening portfolio_v1_FINAL(2).png_`; a second later the caption says
`wrong one.`, the screen flashes and shatters old-Windows style into 24 shards
that fall away, and the real hero rises in underneath. The narrative is the
site's own story: the loud version got opened by mistake and chucked out for
the simplified one.

Why this shape, and not a crumple: a paper crumple needs either a video or a
WebGL cloth sim; the shatter is pure CSS (`clip-path` polygons on full-screen
copies of the image, one keyframe, per-shard custom properties) and reads
instantly as "old computer". It also gives the hero time to load: the hero
mounts under the overlay from the first frame, so the intro doubles as the
loading screen the owner asked for.

Timings (`intro.tsx`): image-gated start capped at 1.8s, hold 1.5s with the
caption flip at 1.0s, shards staggered by distance from the impact point (up
to ~0.3s) on a 0.8s gravity curve, unmount at hold + 1.2s. Every phase is a
`setTimeout` (D8). Reduced motion skips it entirely. The dead `Preloader`
component and its CSS were removed in the same change.

**Hero print.** The desktop "Fig. 01" panel and the faded mobile background
photo are replaced by one big framed print on every size: the photo sits in
the see-through window of the owner's scanned 1979 photo card (window made
transparent, scratches kept as an overlay so the print reads as worn), tilted,
taped at the top, with three stickers from section 06 peeking around it.
This also removed the FLIP's mobile bug where the one-line name overflowed
the viewport on first load.

## D34. Covers and the hero photo anchor to the top, never the centre

Following the owner's direction: project covers were cropping their own titles
off. The covers are authored at aspect ratios from 0.85 to 1.78 but are shown
in fixed 4/3 (the cursor panel) and 16/9 (inline and the case-study header)
boxes, so `object-cover` with the default centre position trimmed a portrait
cover by roughly a quarter off the top and the same off the bottom, and the
title lives at the top.

`ProjectCover` and the hero print now use `object-top`: the crop starts at the
top edge and takes whatever fits. Album covers were left alone (square art in
square boxes, nothing is cropped) and so were the two hover photos in section
04, where the framing is deliberate and no text is involved.

## D35. Experience is a till receipt, and the site gets pinned stickers

**The card-holder photo and the typewriter described here were cut in D36**;
the receipt itself, the fold-out line items and the stickers all stand.

Following the owner's direction, with his references (a Receiptify receipt
held at the top and running into a typewriter, a crumpled receipt with stickers
pinned to it). Section 03 is now `sections/experience.tsx`:

- **One world at final size.** The card (cropped from his own cutout photo so
  it lines up pixel for pixel over the full photo), the receipt paper tucked
  under it, and the typewriter at the bottom are laid out once at their resting
  size, in units of the receipt width (`G` in the file, printed by
  `scripts/gen-experience-assets.py`). The receipt is real DOM: every line
  item is a button that unfolds its bullet points, and unfolding just makes the
  page longer.
- **A pinned stage zooms into the card.** Over `PIN_VH` of scroll the world
  scales from "the whole photo sits at two thirds of the viewport" to 1, about
  the card's centre. Because he is to the right of the card, the zoom itself
  pushes him out of frame; the full photo also slides right and fades so only
  the card and the fingers holding it remain. Then the stage releases and the
  receipt hanging below it scrolls natively. The section reserves that overflow
  as `padding-bottom`, measured from the world's real height with a
  `ResizeObserver`, so the scroll length always matches, unfolded or not.
- **Text is never scaled at rest.** Only during the zoom is the receipt under a
  transform, so its mono type stays crisp.
- **Robustness:** everything is a pure function of scroll position; the resting
  layout is scale 1 with the holder faded out; reduced motion skips the pin.
- **Paper:** thermal cream with a procedural crumple map multiplied in, grain
  and faint print banding on top, dashed rules, a CSS barcode, and the footer
  lines from Receiptify (`ITEM COUNT`, `TOTAL: 4 YRS`, `AUTH CODE` is his roll
  number, in `data/experience.ts`). A blinking `STILL PRINTING_` is the last
  line before the paper disappears into the roller.
- **The machine** is the OMONT typewriter from his reference, cropped from the
  roller down. Its provenance is recorded in `resources/README.md`; it should be
  replaced with an owned or licensed image before any commercial use.

**Stickers elsewhere.** The eleven images in his "more stickers" drop were
placed with `components/common/pinned.tsx`: die-cut ones (flat background
removed with `scripts/cutout.py`) as stickers, photographs kept whole in a
polaroid frame, taped down, or pushpinned. None sit near the projects, which
stay serious. Where each one went is listed in `resources/README.md`. They are
decorative (`aria-hidden`, no pointer events) and hidden below `sm`/`md`/`lg`
where they would crowd a phone.

## D36. The receipt stands alone: no holder photo, no typewriter, bigger type

Following the owner's direction after seeing D35 live: the photo of him holding
the card and the typewriter at the end were both cut. The receipt was too small
to read comfortably, and a portfolio has to be read.

- The paper is now up to 640px wide with mono type at `0.86rem` (`0.95rem`
  from `sm`), and it still grows: a pinned stage scales it about its top edge
  from `0.72` to `1` over `70vh` of scroll (`0.88` on phones, where it already
  runs edge to edge), then releases so the rest scrolls natively at full size.
  Type is never scaled at rest.
- The ending is a perforation: `tear here`, a serrated bottom edge (a
  `clip-path` polygon, so the shadow is a `drop-shadow` on the wrapper and
  follows the teeth), and a narrower "customer copy" stub torn off and hanging
  askew below with the blinking `still printing_`.
- **Stickers never cover the print.** The four decorations sit in the margins
  beside the paper (positioned off `left: 100%` / `right: 100%`) and only from
  `lg`, where there is a margin to sit in.

`holder.webp`, `card.webp` and `machine.webp` were removed and
`scripts/gen-experience-assets.py` now only generates the crumple map.

## D37. Accent colour and display face changed, owner request

**The typefaces were superseded by D38.** The accent colour stands.

The owner felt the red-pencil orange (`#d5392a` light / `#ff5a44` dark) read as
generic "AI-built" branding, specifically because it sits close to
Anthropic/Claude's own orange (`#d97757`). Explored live via a set of curated
font-pairing + colour previews (built as a throwaway comparison tool, not part
of the site), then picked a specific combination rather than one of the
preset pairings wholesale.

- **Accent colour** (`--brand` / `--brand-strong` / `--brand-tint`, both
  themes) is now a wine/plum: `#6b3a52` light, `#b9467e` dark. Derived
  light/dark strong and tint values were computed to keep WCAG contrast
  (light strong 9.4:1, dark strong 6.3:1 against paper; base brand alone
  7.1:1 light, 3.7:1 dark, consistent with the existing pattern where
  `--brand` alone is decorative and only `--brand-strong` is required to pass
  AA for small text and links).
- **Display face** (`--font-sans` / `--font-display`, the "Hand" voice) is now
  Libre Franklin, replacing Archivo. Self-hosted via
  `@fontsource-variable/libre-franklin`.
- **`--font-serif`** now points at Fraunces (variable, italic), replacing the
  Archivo alias from D4. It is used only for the short italic accent word
  inside a heading (`font-serif italic`, e.g. "Things I *like.*"), never for a
  full heading or body copy. Self-hosted via `@fontsource-variable/fraunces`
  (`standard.css` and `standard-italic.css`).
- The one hardcoded, non-token accent usages were updated to match: the
  pushpin gradient in `.pinned__pin` (`index.css`), one blob fill in
  `BackgroundField`, `scripts/gen-og.mjs`'s independent OG/favicon palette,
  and `public/favicon.svg`.

**This explicitly supersedes the "do not re-propose a display face change"
guardrail in D4** and the "editorial serif... rejected" line in D1. Both were
correct defaults for unrequested changes; this one was requested. Do not
re-revert to Archivo/orange, and do not swap the display face or accent again
without another explicit request, the same guardrail now just points at the
new values.

## D38. One typeface, no template chrome, a neutral grey ground

The owner asked for every font from the usual AI pool, and the italic cursive
accents, to go. This supersedes the type half of D37; its plum accent stays.

- **Anek Latin** (Ek Type, Mumbai) carries everything. It has a width axis, so
  headings run at 125% width and 800 weight, and running text at normal width.
  One family, told apart by width instead of by a second font.
- **B612 Mono** appears only on the receipt and in the intro's fake terminal
  line. **Patrick Hand** appears only on things that are written by hand.
- Libre Franklin, Fraunces, Archivo, IBM Plex Mono and Instrument Serif were
  removed.
- Also removed: section numbers, uppercase labels above headings, middle dots
  between words, italic accent words, scroll-triggered fade-ups, the blurred
  colour blobs and film grain.
- The cream paper became a neutral studio grey (`--paper: #e5e6e5`), so the
  objects and project colours carry the colour. It is one block of tokens in
  `src/index.css`.

## D39. The terms strip is gone

`TermsBanner` repeated the discipline list that the hero already states, one
scroll earlier. The hero keeps the list. Selected Work follows directly.

## D40. Selected Work is eight objects you can use

The owner wanted real depth, and something to do. This supersedes D16.

Each project is a procedural three.js model of the thing he designed, and
tapping it does what that thing does: the stretcher levels itself, the pill box
opens, the parking app books a spot. The section takes on the project's colour.
Models live in `src/three/toys`, and the action label and colours in
`projects.ts`. The project page opens on the same object. The order in D26 is
unchanged.

The covers remain as the fallback when WebGL is missing or slow.

## D41. Objects do what they look like they do

- **Hero card**: the photo, its frame and the bar behind him are separate
  layers. Stickers peel off and stay where they are put (`localStorage`). The
  card turns over.
- **Postcard**: the visitor's words appear on its blank side as they type.
  "Post it" opens their mail app. There is no server, so nothing is sent or
  stored by the site.
- **Receipt**: the end tears off and opens the resume (D42).
- **Records, folders, stickers**: the shelf can be flicked, folders show the
  projects made with that tool, stickers can be thrown, shaken and tidied. On
  touch the desk is locked until asked, so it never traps the page scroll.

**Rejected:** copying the 3D e-card that prompted this. Its building blocks
(artwork cut to its own outline, extruded layers, a paper normal map, soft
shadows) were used on objects that are already his.

## D42. The receipt is real paper, and the end really tears

The owner called the first tear-off stub weak in texture and execution.

- The paper is baked from a height field of folds, crinkles and fibre, lit once
  (`scripts/gen-experience-assets.py`). A second layer rubs the print off along
  the folds. No blend modes or filters, so it is cheap to scroll.
- The stub is now the same sheet at the same width, joined by a perforation,
  and it bends and tears as cloth physics. It used to be a narrower rectangle
  with cartoon teeth.
- The barcode is a real Code 128 of the site's address.
- The scroll-driven scale from D36 is gone.

## D43. The copy sounds like him

The owner: "i dont write or talk like that... it need not sound too
professional". Copy is short, plain and first person, the way he would say it to
a friend. No slogans, no "platform", "end-to-end", "leverage" or "cohesive".
Facts, names and numbers stay exact. This applies to all new copy.

## D44. No animation library

framer-motion was removed. It was 48 KB of the first load, used for dragging
stickers. `src/lib/toss.ts` and `src/lib/desk.ts` do that now. The custom cursor
no longer uses a blend mode, which made the browser redraw the whole page behind
it on every move.

## D45. Every project gets a set, not just an object

The owner asked to take the site as far as it can go. The objects were small
and floated on flat colour, so each now stands in a scene that shows what the
project is for: a street with a free bay, a bedside table, a road with a pothole.

- Sets are painted in shades of the project's own colour. The object keeps its
  real colours, so it still reads first.
- The canvas fills the section, and the same one follows you to the project page.
- The list, arrows, action button and links stay plain HTML on top.

## D46. Things do what they say

Music plays, on a record player. "Tap" is a light switch wired to the site's
theme, "Touch" is something soft to squeeze. The photo on the other card stays.

## D47. Sound is off until asked for

Handling sounds are synthesised in `src/lib/sound.ts` (no files) and switched on
with the speaker in the nav. A portfolio gets opened in offices. Records are the
exception, since pressing play is asking.

## D48. One long printed page, and one long dog

The owner said the sections felt like separate ideas. Two things now hold them
together. Every section is a sheet in the same print: flat ink, the same paper
grain, a halftone where one colour takes over from the next. And one dog, cut
from museum quilts, runs from About to the footer behind all of it.

- The colours come from the matchbox labels, which fit his folder art and the
  project colours that were already there.
- The nav takes the colour of the section under it.
- The projects were left alone on purpose. The sheets only overlap their edges.

## D49. The folders have something in them

They used to be pictures that fanned out covers. Each now opens into a small
working joke about its program, with the projects it was used on beside it. The
Claude Code and ChatGPT ones say they are not the real thing.

## D50. Nothing is used twice

Five near-identical worms, the same stickers on the hero, desk, stamps and blind
box: gone. Each picture has one home. Decorations pinned to sections for no
reason moved to the desk, which is where things he likes belong. New ones are
public domain: matchbox labels, quilts, an 1890 card, Muybridge's elephant.
Sources are in `resources/README.md`.
