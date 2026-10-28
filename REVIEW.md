# Review notes

Corrections from the human reviewer, newest first. They override everything else.

## Review 5 (after commit a1dfe66, X01 to X03)

Checked on this machine: `npm run verify` passed (29 e2e). The AI now uses sourced data only, the "AI skills are
zero" test holds it there, and commit names match their content. Good work. Two gaps:

- **The citation guard does not catch the case it was written for.** I put the Review 4 version of
  `src/sim/carStats.ts` back (`git show 6f8be7f:src/sim/carStats.ts`) and the citation test passed. It takes its
  tokens from the comment itself, so a comment that quotes the RESEARCH line always matches, even when the value
  on the next line is invented. The guard must compare the cited line with the VALUE, not with the comment.
- **The bench measures a quiet race.** `slowFrames: []` comes from 10 s with almost no combat. With forced
  combat (`scripts/bench-combat.mjs`, one explosion, one shot and one mine every 400 ms) I measured frames of
  1280 ms and 996 ms. With explosions only every 400 ms: 88 ms. One explosion every 2 s: 15.6 ms. So the stall
  appears when many effects pile up (pool exhaustion, wrecks, respawns or particle growth).
- **Slow-frame logs do not name a cause.** Each slow frame lists "exhaust, damage smoke, ..." for every particle
  emitted. It must list the gameplay events of that frame: explosion N, shot, mine, wreck, respawn, pool grow,
  new material.

## Review 4 (after commit 6f8be7f)

Checked on this machine: `npm run verify` passed (29 e2e in 1.9 min). The shop now sells the real catalog, the
player's stats follow driver, car and parts, the explosion no longer hides the car ahead, and the labels do not
overlap. Good work. Two claims did not hold:

- **Invented data, again.** `src/sim/carStats.ts` gives Rip +1 Acceleration, Shred +1 Top Speed, the boss +1 on
  all four skills, and armor and engine levels by division. It cites RESEARCH.md lines 392 to 394. Those lines
  give the car colour and model only. They say nothing about skills or parts. The only sourced rule is line 403:
  "Opponents upgrade their armor ("Body") when you do." A citation must point at a line that says the value.
  When RESEARCH has no value, the AI gets no bonus, and the code says `// unknown: RESEARCH has no data`.
- **"No freeze" is false.** `.run/bench.json` shows `minFps: 8` (High) and `minFps: 9` (Low): one frame takes
  about 125 ms. The 1 s stall became a 125 ms stall. Nothing proves the explosion no longer compiles shaders.
- The last commit is named "W05" but it is Review 3 follow-up work. Name commits after the milestone they close.

## Review 3 (after commit 14412fb, V01 to V07)

Real progress: 36 tracks, the kit on six planets, a 2P split that matches the reference, distinct planet looks.
These claims did not hold when checked:

- **Invented data.** All seven drivers in `src/sim/championship.ts` have skills that do not match RESEARCH.md
  3.1 (`sed -n '361,384p' docs/RESEARCH.md`). Snake is Acceleration + Top Speed, not Accel + Turn. "Armor" is not
  a driver skill. Cyberhawk is from Serpentis. Never type game data from memory: copy it from RESEARCH.md and
  cite the line in a comment. Unknown means unknown; write it as such.
- **Menus are pop-ups over a live race.** The driver select shot shows smoking cars racing behind the panel. Every
  screen in RESEARCH.md 7.4 is a full screen of its own, and the race does not run behind it.
- **Combat shot is unreadable.** Smoke hides the cars, the explosion is a flat yellow blob, the four position
  labels pile up on each other. Compare with `docs/reference/snes-race-hd.webp`: cars stay readable while
  smoking.
- **"86 fps at 1080p" has no evidence.** Nothing in the repo measures it. A number in STATE.md must come from a
  script anyone can run again, with its output saved under `.run/`.
- **"verify passed" did not reproduce.** Two full runs on the same machine failed 6 and 8 e2e tests, all because
  the game took more than 20 s to boot while the machine was busy. Boot time is a production problem too.
- Rule from now on: every claim in a commit message or STATE.md names the command that proves it and its result.

## Review 2 (after commit 0112d81, Chem VI visual overhaul)

The target is now "production ready": a player who knows the SNES game must recognise every screen at a glance,
and it must look better than the original. The standard is the reference screenshots in `docs/reference/`
(local only, never copy pixels from them) and the numbers in `docs/ART-TARGET.md`.

- Chem VI was rebuilt by hand in `src/render/trackKit.ts` to show what "matches the reference" means: camera
  scale, black road with the red diamond grid, curb with studs and spikes, walls of canister tiers, monster
  trucks, pixel HUD, pink 1ST..4TH labels. Use it as the pattern for everything else.
- Every milestone now ends with a side-by-side comparison (V01 explains how). Judge it like a player: if you
  would not mistake our frame for a remaster of the reference, it is not done.
- The five other planets still use the old box plateau (`plateauMesh.ts`). They look like a prototype next to
  Chem VI. That is the biggest gap.
- Planets 2 to 6 have one track each; the original has 5, 6, 7, 7 and 7. The championship is not real until all
  36 tracks exist.
- Frames are expensive in the software WebGL the tests use. Scripted `step()` no longer draws; `probe()` and
  `pixelStats()` draw on demand. Keep it that way: never add a draw inside `step()`.
- Automated runs are silent. Keep `audio.setSilent(true)` under `navigator.webdriver`, `?mute=1` and manual mode.
- Claims in commit messages and STATE.md must match what verify and the screenshots show. "All green" with a red
  test, or "tracks" when there is one track, is not acceptable.
