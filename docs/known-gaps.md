# Known gaps

Real, low-risk, and safe to pick up when touching the surrounding code.

## Needs the owner

- The Rapido entry in `src/data/experience.ts` is one line until he adds more.
- Social scrapers get the homepage card for project links, because the site is
  client rendered (D14). Per-project cards would need prerendering.

## Unverified

- The 3D has only been run in software rendering, never on a real phone or GPU.
- Apple's embedded player for whole songs has only been tested with a stand-in,
  because its host was not reachable from where it was built.

## Environment notes

- The dev launch config lives at `../.claude/launch.json`, **outside this
  repository**, so a fresh clone has no port 5200 config. `npm run dev` still
  works, it just picks Vite's default port.
- The in-editor browser preview freezes animation frames. Screenshots time out
  and transitions stall mid flight. Verify motion via DOM inspection and on the
  deployed site, not by screenshot.
