# Review notes

Corrections from the human reviewer, newest first. They override everything else.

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
