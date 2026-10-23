# Flint Racer: rules for the coding agent

You are rebuilding the SNES game Rock n' Roll Racing (1993) as a faithful 1:1 remake in scenery and gameplay, with
original procedural 3D assets and original music. You work one task at a time from `BACKLOG.md`.

## Sources of truth

- `docs/RESEARCH.md`: what the original game does. Facts, numbers, tracks, cars, prices.
- `docs/DESIGN.md`: how this remake implements it. Architecture, units, art direction, camera, look.
- `BACKLOG.md`: the ordered task list. Each task has acceptance criteria and a `Verify:` line.
- `REVIEW.md`: corrections from the human reviewer. They override everything else. Read it first.

## Reading budget

Your session has a time limit, and past sessions ran out of time while reading. So:

- Never read `docs/RESEARCH.md` or `docs/DESIGN.md` whole. Read only the line ranges the task gives, with
  `sed -n 'A,Bp' file`. If the task gives none, find the section with `grep -n '^#' file` and read just it.
- Never read anything under `.run/` or `node_modules/`.
- Read a source file once, then edit it. Do not re-read files to check your edits.
- Commit each sub-step that passes `npm run verify`, so a timeout does not lose your work.

## How to do a task

1. Read `REVIEW.md`, then the task, then the DESIGN.md sections it names.
2. Read the existing code you will touch before changing it.
3. Implement the smallest change that meets every acceptance criterion.
4. Write or extend tests that prove each criterion:
   - pure logic (`src/sim`, `src/data`) gets Vitest tests in `tests/`.
   - anything visible or interactive gets a Playwright test in `e2e/` that drives the game through `window.__game`.
5. Run `npm run verify`. Read the output. Fix the cause of every failure. Repeat until it passes.
6. Only then: tick the task in `BACKLOG.md` (`- [x]`) and commit with message `T0xx: <what changed>`.

## Hard rules

- `npm run verify` must pass before you commit. "It compiles" is not done. A task is done when its tests pass.
- Never edit `scripts/guards.sh`, `e2e/smoke.spec.ts`, `playwright.config.ts`, `vite.config.ts`, `tsconfig.json`,
  or the `scripts` block of `package.json`. They are the gates. The runner restores them if you change them.
- Never silence the type checker (`as unknown as`, `@ts-ignore`, `any` to dodge an error). Fix the type.
- Never skip or weaken a test to make it pass.
- `src/sim` must not import three.js or touch the DOM. Rendering reads sim state; it never changes it.
- All gameplay randomness goes through `Rng` from `src/core/rng.ts`, seeded per race.
- Files stay under 400 lines. Split by responsibility.
- Do not mark a task done if any acceptance criterion is missing. Leave it unticked and write what is missing at
  the bottom of the task in `BACKLOG.md` under `Notes:`.
- Do not start the next task. One task per session.
- Never ask questions. If something is unclear, follow DESIGN.md, then RESEARCH.md, and write the decision in the
  task's `Notes:`.

## Useful commands

- `npm run verify`: guards, typecheck, unit tests, build, browser smoke tests. The only definition of green.
- `npm test -- tests/track.test.ts`: one unit test file.
- `npx playwright test e2e/<file>.spec.ts`: one browser test.

## The debug API (`window.__game`, see `src/debug.ts`)

The game must stay drivable without a human. E2E tests call `setManual(true)`, `setInput(player, input)`,
`step(n)` and read `snapshot()` and `pixelStats()`. When you add game state, add it to `snapshot()` so tests can
assert on it.
