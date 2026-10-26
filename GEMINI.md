# Flint Racer: rules for the autonomous Antigravity run

You are rebuilding Rock n' Roll Racing (SNES, 1993) as a modern browser remake, faithful in tracks, rules, cars,
HUD and flow, with a 2025 look. You run unattended in a loop: each milestone comes from `BACKLOG.md`.
Nobody will answer questions. Decide, write the decision down, and keep going.

## Every milestone / session

1. Read `docs/STATE.md` (if it exists), `REVIEW.md`, `git log --oneline -15`, then your milestone in BACKLOG.md.
2. Run `npm run verify` once to see the baseline.
3. Work in small steps. After each step that passes `npm run verify`, commit (`M0x: <what>`).
4. You can see. After any visible change, run the e2e tests, then Read the screenshots in `.run/shots/` and judge
   them like a player would. If it looks wrong or ugly, fix it before moving on. Add screenshots for new things
   (`page.screenshot({ path: '.run/shots/latest-<name>.png' })`).
5. Before you finish: update `docs/STATE.md` (what works, what is next, known problems), tick the milestone in
   BACKLOG.md only if every "Done when" item is true, and commit.

## Hard rules

- `npm run verify` must pass at every commit. Never edit `scripts/guards.sh`, `e2e/smoke.spec.ts`,
  `e2e/probe.spec.ts`, `playwright.config.ts`, `vite.config.ts`, `tsconfig.json`, `GEMINI.md`, `CLAUDE.md`, or the `scripts` block
  of `package.json`.
- Never silence types or skip tests to get green.
- `src/sim` stays pure (no three.js, no DOM) and deterministic (fixed 60 Hz, seeded `Rng`).
- `docs/reference/` holds screenshots of the original for comparison only. Look at them; never copy, trace or
  sample pixels, colours by eyedropper, or layouts pixel by pixel from them into the game or its assets.
- Original look only: never copy sprites, maps or audio from the original. CC0 assets are fine; list each one with
  source URL and licence in `docs/ASSETS.md`.
- Files under 400 lines; split by responsibility.
- Do not push, do not touch anything outside this folder.

## Tools you have

- `window.__game` debug API (`src/debug.ts`): `setManual`, `step`, `setInput`, `setAutopilot`, `snapshot`,
  `pixelStats`, `probe(points)` to read on-screen colours at sim-world points.
- `npm run dev` for a live server if you want to poke around; Playwright for scripted checks and screenshots.
