# Animation

Motion here is a feature, not decoration. Without it the site reads like a PDF.
With too much of it, it stops reading as professional. This document records the
principles and, more importantly, the **robustness rules** that were learned from
real failures.

## Principles

1. **Mechanical, not sprung.** Motion is torqued, it settles, it never bounces.
   The signature easing is `cubic-bezier(0.16, 0.84, 0.3, 1)`. The intro's
   longer glide uses a slow ease-in-out, `cubic-bezier(0.76, 0, 0.24, 1)`.
2. **Motion is an answer.** Things move because the visitor picked them up.
3. **Restraint.** One idea per moment. Motion guides attention; it never
   performs for its own sake.
4. **Everything honours reduced motion**, but reduced motion should not mean
   dead. See below.
5. **Fine-pointer effects are gated.** The custom cursor and pointer parallax
   only run on `(pointer: fine)`.

## Robustness rules

**These are not stylistic. Breaking them has broken the site before.**

1. **Content is visible by default. Motion may only hide it temporarily.**
   Never build a reveal where the resting state is hidden and JS is required to
   show it. If the script fails, the page must still be readable.
   Implementation: `.hero-stagger` is visible by default and only hidden while
   `.hero-intro[data-hero-ready='false']` is actively covering it.
2. **Prefer CSS transitions/animations over JS rAF for anything that gates
   visibility.** CSS runs on the compositor and survives throttling.
3. **Any full-screen overlay must remove itself on a hard `setTimeout`,**
   independent of animation callbacks. An overlay that waits on an animation
   event can get stuck covering the entire site if that event never fires.
   This actually happened with a Framer Motion driven preloader whose rAF never
   advanced.
4. **Use `animation-fill-mode: backwards`, not `both`,** for entrance keyframes.
   With `backwards`, the resting state after the animation is the element's
   natural (visible) state. With `both`, a frozen or failed animation can hold
   the element at its hidden `from` state forever. See the `cs-*` animations.
5. **No scroll-triggered entrances.** Sections are simply there. Motion answers
   something the visitor did.
6. **Measure before you transform.** Any FLIP must clear existing transforms
   before `getBoundingClientRect()`, or a re-invoked effect (React StrictMode
   double-invokes effects in dev) will measure an already transformed element.

## Reduced motion

The global rule in `index.css` collapses all animation and transition durations
to `0.01ms` under `prefers-reduced-motion: reduce`.

The 3D scenes check it too (`Stage.still`): springs jump to their end state, so
every action still works but nothing swings or drifts.

The hero intro is skipped entirely under reduced motion and lands directly on the
resting hero.

## The motion system

### 3D scenes (`src/three`)

See [`3d.md`](./3d.md).

### Intro: the wrong portfolio shatters (`components/common/intro.tsx`)

The first-visit moment. The owner's old maximalist "PORTFOLIO" collage opens
on a dark, scanlined screen as if someone launched the wrong file
(`opening portfolio_v1_FINAL(2).png_`), the caption admits `wrong one.`, a
flash, and the screen shatters old-Windows style: shards thrown away from an
impact point fall off the bottom on a gravity curve while the real hero rises
in underneath.

- Runs **once per browser session**, gated by `sessionStorage.introPlayed`,
  and only on the homepage because only `Hero` mounts it.
- **The decision to play is made during render, not in an effect.** `Hero`
  seeds its state from `shouldPlayIntro()` so the very first paint already
  carries the overlay. Deciding it in `useEffect` painted the hero for one
  frame first, which read as the page glimpsing then snapping into the intro.
- **The hero renders underneath from the start**, so the site loads while the
  collage is up.
- **The collage always fits the viewport whole** (`background-size: contain`),
  so a phone never gets a zoomed-in crop of a landscape image. A dimmed `cover`
  copy (`.intro-ambient`, opacity `0.28`) fills the letterbox, and fades out as
  the pieces fall.
- Shards are full-viewport copies of the collage clipped with `clip-path` to a
  **jittered grid whose neighbours share corner points**, so there are no gaps.
  Crack offset, fling direction, spin and delay come from a seeded PRNG and are
  passed as custom properties, so one CSS keyframe drives all 24.
- **The break is two-stage in a single keyframe**: the pieces first separate a
  few px along the line from the impact point (the crack, eased out), then
  gravity takes them (eased in), with per-keyframe `animation-timing-function`.
  Pieces nearest the impact let go first.
- **Shards are mounted 300ms early, resting exactly on the screen**, and only
  animate once the root has `.is-breaking`. Nothing changes on screen when they
  mount, but the compositor has rasterised all 24 before the break, so a slow
  machine cannot hitch on the first frame of the fall.
- The scanline and vignette veil lives on `.intro::after`, above both the whole
  screen and the pieces, so arming is invisible; it clears when the glass does.
- Every phase change is a hard `setTimeout` (`WRONG_AT = 1350`,
  `ARM_BEFORE = 300`, `HOLD = 1900`, `FALL = 1450`, `LOAD_CAP = 2000`); the
  image only gates the start of the hold, capped at `LOAD_CAP`, and the overlay
  unmounts on a timer regardless.
- `.hero-stagger` content is visible by default and only hidden while
  `.hero-intro[data-hero-ready='false']`; `ready` flips as the shards begin.
- Reduced motion skips the whole thing and lands on the resting hero.

**Verifying it:** the preview browser throttles rAF to roughly 1fps while the
overlay is up, so screenshots stall and a computed style read mid-transition
returns a frozen value (`.intro-ambient` reads `opacity: 0` there while a fresh
probe element with the same classes correctly computes `0.28`). Check the phase
order by polling the DOM, and scrub the real animation by pausing
`document.getAnimations()` and setting `currentTime`.

The earlier per-word FLIP name intro was retired with this, see
[`decisions.md`](./decisions.md#d33-the-intro-is-the-wrong-portfolio-being-thrown-away).

### Experience receipt (`sections/experience.tsx`, `three/receipt-stub.ts`)

The end of the receipt is a small cloth simulation: a grid of points that
barely stretches and resists bending, hung from the perforation. Strain past a
limit lets one point go at a time, and points next to a gap go sooner, so the
tear runs along the holes from wherever it is pulled. A pull opens the resume
on release, a tap or Enter opens it and the sheet tears itself. Then a new end
prints. Under reduced motion, or without WebGL, it is a plain link.

### Case-study entrance (`cs-rise`, `cs-fade`)

The title rises out of a mask and the text fades up when a project opens. Pure
CSS keyframes with `backwards` fill, staggered by inline `animationDelay`.

### Work index (`components/common/work-index.tsx`)

The active row's letters widen along the font's width axis while the section
crossfades to the project's colour. Hover or focus previews a project, click
opens it, and the arrows step through.

### Record player and shelf (`sections/music.tsx`)

Tapping a sleeve drops that record on the player, and the sound starts when the
needle lands. Every step has a timeout, so the music never waits on an animation.
Dragging the record scratches it.


Drag or flick with momentum, endless in both directions. Only the records near
the viewport are mounted. A drag never counts as a click. Resting a mouse on the
shelf stops the drift, but a drag, a trackpad swipe or shift and the wheel still
moves it. Once a clip ends the next record goes on; a small bar follows you down
the page so it can be stopped from anywhere.

### The long dog (`components/dog`)

`route.ts` measures the sections and draws one line through them, `long-dog.tsx`
paints it, `ends.tsx` is the tail and the head. He is laid out again when a
section changes size and is otherwise still, so scrolling costs nothing. He is
kept out of the text column and only crosses behind things marked
`data-dog="cross"`. Only the tail, eyes, ears and jaw move.

### Folders (`sections/skills.tsx`, `components/toys`)

Picking a folder flies its sheet out of it. The sheet is always there: the flight
is a Web Animation on top, so a skipped one changes nothing. The toys load when
the section is near.

### Things I like (`sections/likes.tsx`)

Stickers carry the speed they are thrown with and stay inside the board. Shake
scatters them, Tidy up returns them. One loop in `src/lib/desk.ts` moves them
all and sleeps when nothing moves. On touch the board scrolls the page until
"Let me drag" is pressed. Tapping a matchbox slides it open.

### Route mask (`components/common/route-mask.tsx`)

The transition between project pages. Opening a project from the homepage
carries its object across instead, see [3d.md](./3d.md#the-bench). Eight vertical bars scale up to cover the screen,
the route swaps underneath while covered, then the bars scale away, staggered.

- Every phase change is driven by a hard `setTimeout`, never by `animationend`,
  so the mask cannot get stuck covering the site (robustness rule 3).
- Bars are absolutely positioned with a 1px overlap on each edge. Flex sizing let
  each bar's own compositor layer round independently and open a hairline seam.
- Skipped entirely under reduced motion: it navigates straight away.

### `CustomCursor`

Two parts, a precise dot and a trailing ring, both `mix-blend-mode: difference`
so they read on any background. rAF lerp smoothing (ring `0.18`, dot `0.45`),
grows over interactive elements, snaps instantly under reduced motion, hidden on
coarse pointers, and the native cursor is untouched when JS is off.

## Verifying motion

The in-editor browser preview **freezes animation frames**: screenshots time out
and transitions stall part way. A computed style read there can show a stuck
intermediate value that is not a real bug.

Verify by DOM instead: check structure and classes, check the **resting** state
(is the element visible, is `transform` back to `none`), and confirm the actual
feel on the deployed site.
