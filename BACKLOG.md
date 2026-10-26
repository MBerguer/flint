# Backlog (Claude run: vertical slice first)

One milestone per session, top to bottom. Each one ends playable, green (`npm run verify`) and committed.
Rules are in CLAUDE.md. Facts about the original are in docs/RESEARCH.md; implementation choices in docs/DESIGN.md.
Code from the earlier Flint run is already here (sim, track walk, physics, race flow, debug API). Keep what works,
replace what does not. You may rewrite anything outside the protected files.

## Slice: one track that looks and feels great

- [x] M01 Audit and green baseline
  - Run the game, take screenshots (`npx playwright test`, then Read `.run/shots/*.png`), read `src/`, and write
    `docs/STATE.md`: what works, what is broken on screen, what is missing for the slice. Fix anything that
    blocks play (crashes, missing plateau, invisible cars, broken road mesh).
  Done when: STATE.md exists, all 4 cars are visible on chem6-1, the road and plateau render cleanly in the
  screenshot, and verify passes.

- [x] M02 Driving feel and camera
  - Make the player car feel like the original: snappy acceleration, slides through corners, bounces off rails,
    hard turn, jump over the gap. Camera at the SNES isometric angle, smooth follow, about 2.5 tiles visible.
  - Add an e2e test that drives a full lap with the autopilot and checks lap time is between 15 and 40 s.
  Done when: a screenshot sequence of a lap (start, corner, jump) looks right to you, and the lap test passes.

- [x] M03 Real car models
  - Replace box cars with good-looking cars. Prefer CC0 assets (for example Kenney "Car Kit" or Quaternius,
    downloaded into `public/assets/` with the licence and source listed in `docs/ASSETS.md`). If none fit, build
    detailed low-poly models in code. Distinct silhouettes for the five cars of RESEARCH 4.1.
    Paint colours per RESEARCH 3.2.
  Done when: a showroom screenshot (`?showroom=1`) shows all five cars and they read clearly at race camera
  distance in a race screenshot.

- [x] M04 Chem VI looks like Chem VI
  - Planet look per RESEARCH 2.3 (`sed -n '154,183p' docs/RESEARCH.md`): mustard ground, dark maroon road with a
    faint grid, red-dotted rails, grey canister cliffs, silos, flaming torches with flickering light, smoke.
    Modern rendering per DESIGN 9: soft shadows, environment map, bloom on emissive things, subtle SSAO.
  Done when: race screenshots look like a polished 2025 take on the original's first planet, at 60 fps on the
  smoke test machine.

- [x] M05 A real race
  - 3 AI cars that race well and fight: forward weapon, drop weapon, boost (RESEARCH 4.1/4.2, DESIGN 7),
    armor, explosions, respawn, money and armor pickups, 4 laps, results.
  - HUD in the SNES layout (DESIGN 8): minimap with the grid and car dots, charges, LAPS and armor spheres,
    position numbers over cars.
  Done when: an autopilot race in e2e finishes with results, at least one kill happened, and the HUD screenshot
  matches the layout.

- [x] M06 Sound and Larry
  - Procedural heavy-rock music loop, SFX (engine, weapons, explosions, pickups, nitro), and the announcer lines
    of RESEARCH 7.1 through speechSynthesis, triggered by sim events.
  Done when: unit tests map events to sounds and phrases, and the options screen can mute each.

## Breadth: the whole game

- [x] M07 All Chem VI tracks and the championship loop on Chem VI
  - Tracks 2-4, the screen flow (title, players, difficulty, driver select, dealer, hub, shop, Bay 2, results),
    economy and points per RESEARCH 1 and 4.
  Done when: an e2e test plays from the title screen through one race and back to the hub with money and points
  updated.

- [x] M08 Drakonis (tracks, look, slime, turbo arrows)
- [x] M09 Bogmire (tracks, look, mud, water)
- [x] M10 New Mojave (tracks, look, oil)
- [x] M11 Nho (tracks, look, ice, snow banks)
- [x] M12 Inferno (tracks, look, lava, reverse arrows)
- [x] M13 Season, divisions, difficulty limits, planet travel, passwords
- [x] M14 Two-player split screen and Vs. Mode
- [x] M15 Polish pass: particles, camera shake, menus styled like the original, balance lap times and AI
- [x] M16 Photo mode with real path tracing (three-gpu-pathtracer), key P
