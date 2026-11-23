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

## Production pass (Review 2): match the reference, then finish the game

Use the V0x prefix in commits. How to compare (every V milestone):
1. Run the e2e tests and open the matching `.run/shots/latest-*.png`.
2. Open the reference frame in `docs/reference/` that shows the same situation (start grid, mid-race close
   action, 2P split).
3. Write the differences you see in `docs/COMPARE.md` under the milestone, as a numbered list, biggest first.
4. Fix them in that order. Re-shoot, re-compare, update the list. Done when the list has no item that a player
   would notice in the first second.

- [x] V01 Chem VI side by side, three situations
  - Add e2e shots that frame the same situations as the three references: `latest-ref-start.png` (start grid,
    cars lined up at the checkered line), `latest-ref-action.png` (two cars side by side mid-race, one damaged and
    smoking, label visible), `latest-ref-2p.png` (2P split: P1 top, P2 bottom, each with its own HUD and minimap).
  - Things already known to be missing: ground far below has no industrial props (pipes, tanks); no tall pylons
    with the red up-arrow sign; no gun turrets on corners; red studs read orange; no grey smoke trail from damaged
    cars; the minimap in 2P must sit at the top left of each half.
  Done when: `docs/COMPARE.md` V01 list is empty of first-second differences and verify passes.

- [x] V02 The track kit on every planet
  - Give `trackKit.ts` a `TrackKitStyle` per planet from RESEARCH.md 2.4 to 2.8 (road, grid or texture, curb,
    stud, spike, wall column shape, light colour, pillar, ground) and props per planet. Replace `buildPlateau` for
    all planets; delete `plateauMesh.ts` when nothing uses it.
  - Each planet gets an e2e shot `latest-kit-<planet>.png` and a probe test like `e2e/trackKit.spec.ts`.
  Done when: all six planets use the kit, each shot reads as its planet from RESEARCH.md, verify passes.

- [x] V03 All 36 tracks
  - Encode the missing tracks from RESEARCH.md 2.4 to 2.8 (Drakonis 2-5, Bogmire 2-6, New Mojave 2-7, Nho 2-7,
    Inferno 2-7), fixing the extraction artifacts the notes mention, and wire them into the season order.
  Done when: `tests/tracks.test.ts` builds and closes all 36 and the championship visits each track twice per
    season.

- [x] V04 Glow and atmosphere
  - Bloom (UnrealBloomPass) on emissive things only: studs, column lights, weapons, explosions, lava, turbo
    arrows. Turn it off under `navigator.webdriver` so tests stay fast. Subtle fog or haze on the ground far below.
  Done when: race shots show glowing red studs and lights in a real browser screenshot (take one with the
    preview, not headless), verify passes.

- [x] V05 Combat feel like the reference
  - Grey smoke puffs from damaged cars (heavier as armor drops), explosion with fireball, debris and flash,
    muzzle flash, mine and oil meshes that read at camera distance, "is about to blow" when one sphere is left.
  Done when: `latest-ref-action.png` matches the second reference in feel; verify passes.

- [x] V06 Menus and screens in the original's style
  - Title, players, difficulty, driver select (portraits), Fast Eddie's dealer, hub with five icons, Gordo's
    shop, Bay 2, results with trophies, planet travel, password: pixel font, the original's layouts from
    RESEARCH.md 7.4, original procedural art.
  Done when: an e2e walk through every screen saves a shot of each and each one is recognisable next to the
    original's layout description.

- [x] V07 Production readiness
  - 60 fps on a real GPU at 1080p in a race (measure with the preview: log frame times for 10 s), quality setting
    for low-end machines, settings and progress saved in localStorage, gamepad, no console errors anywhere,
    loading screen, `README.md` with how to run and play.
  Done when: all of the above is true and written in STATE.md with the measured numbers.

## Hardening pass (Review 3): true data, real screens, evidence

Use the W0x prefix in commits. Every "Done when" names a command; paste its last lines into docs/STATE.md.

- [x] W01 Data fidelity
  - Check every game data table in `src/` against RESEARCH.md and fix it: drivers (3.1, lines 361-384), AI
    opponents and bosses (3.2 and 1.2), cars and where they are sold (4.1), armaments and prices (4.2), parts and
    prices (4.3), points and prize money (1.4), planets, races per division and points to advance (1.2).
  - Add `tests/fidelity.test.ts` that asserts each row against the values in RESEARCH.md, with the RESEARCH line
    number in a comment next to each expected value.
  - Driver skills must change the car through `src/sim/stats.ts` (or wherever stats live); add a test that two
    drivers with different skills get different physics.
  Done when: `npx vitest run tests/fidelity.test.ts` passes and no value in src/ disagrees with RESEARCH.md.

- [x] W02 Screens are full screens
  - Each screen of RESEARCH.md 7.4 fills the window with its own background and art; nothing of the race is
    visible behind it. The race scene is not rendered and the sim does not step while a menu screen is shown.
  - E2E: on each menu screen, `snapshot().tick` does not change over 1 s and the game canvas is hidden or covered.
  Done when: `npx playwright test e2e/screens.spec.ts` passes with those checks and each screen shot shows no
    race behind it.

- [x] W03 Readable combat
  - Damage smoke stays behind and above the car and thins out, so the car body stays visible. The explosion has
    a layered fireball (core, flame, dark smoke) with a short light flash. Position labels never overlap: offset
    or stack them by screen position.
  - E2E: with a car at one armor sphere and smoking, `probe()` on its hood still reads its paint colour; label
    screen boxes do not intersect.
  Done when: `npx playwright test e2e/refChem6.spec.ts` passes with those checks and `latest-ref-action.png`
    reads as clearly as `docs/reference/snes-race-hd.webp`.

- [x] W04 Measured performance
  - Add `npm run bench`: it opens the game in a real GPU-backed Chrome (Playwright `channel: 'chrome'`, headed),
    runs a 4-car autopilot race at 1920x1080 for 10 s, and writes average fps, p95 and p99 frame time to
    `.run/bench.json`. Also report the same for the Low quality setting.
  Done when: `npm run bench` runs, `.run/bench.json` exists, and STATE.md quotes it.

- [x] W05 Fast, reliable boot
  - Measure boot time (page load to `window.__game.ready`) and log it from the smoke test. Cut it: load the path
    tracer only when photo mode starts (dynamic import), create the bloom composer only when bloom is on, avoid
    work at module load.
  - Target: ready in under 5 s in the headless test browser on an idle machine.
  Done when: `npm run verify` passes twice in a row on this machine and the logged boot time is under 5 s.

## Truth pass (Review 4): sourced AI, no stalls

- [x] X01 AI cars use sourced data only
  - Remove every AI skill and parts value that RESEARCH.md does not state. Rip, Shred and the boss get zero
    skills and level 0 parts, with the comment `// unknown: RESEARCH has no data`.
  - Keep what is sourced: the boss car model per planet (lines 29 to 34), deep purple paint (line 394), and
    line 403: when the player buys an armor level, each AI car gets the same armor level.
  - Test in `tests/fidelity.test.ts`: AI skills are all zero; after the player buys Rhino Skin, every AI car has
    armor level 1; before, level 0.
  - Add a guard to `tests/fidelity.test.ts`: every `docs/RESEARCH.md line N` comment in `src/sim/` points at a
    line that contains at least one word or number from the value next to it. Read the cited line in the test.
  Done when: `npx vitest run tests/fidelity.test.ts` passes and `grep -n "accel: 1" src/sim/carStats.ts` prints
    nothing.

- [x] X02 No frame over 50 ms during a race
  - Find the 125 ms frame. Log every frame over 50 ms during `npm run bench` with the game time and what
    happened in that frame (first explosion, first shot, first mine, lap change, new particle type).
  - Fix the cause. If it is shader compile, warm up every material and light at load with
    `renderer.compile(scene, camera)` after all pooled effects are in the scene.
  - Ignore the first 2 s after the race starts in the measurement only if that window is reported on its own
    line in `.run/bench.json` (`warmupMaxMs`).
  Done when: `npm run bench` writes `maxFrameMs` under 50 for High and Low after warmup, `.run/bench.json`
    lists `slowFrames` as an empty array, and STATE.md quotes both numbers.

- [x] X03 Honest commit names
  - Each commit names the milestone it closes (`X01: ...`). Review follow-up work without a milestone uses
    `Review N: ...`.
  Done when: `git log --oneline` after this pass shows X01, X02 and X03 commits with matching content.

## Stress pass (Review 5): guards that bite, frames that hold under combat

- [x] Y01 Citation guard checks the value
  - Rewrite the citation test in `tests/fidelity.test.ts`: for each `docs/RESEARCH.md line N` comment, take the
    tokens from the CODE on that line or the next code line (numbers, quoted strings, identifiers on the value
    side of `:` or `=`), never from the comment text. At least one value token must appear in the cited line.
  - A value of `0` with `// unknown: RESEARCH has no data` needs no citation and is skipped.
  - Add a negative test: run the same checker on the Review 4 file (`git show 6f8be7f:src/sim/carStats.ts`,
    saved as `tests/fixtures/carStats.invented.ts`) and expect it to report Rip, Shred and boss values as
    unsourced.
  Done when: `npx vitest run tests/fidelity.test.ts` passes, and the negative test proves the old file fails.

- [x] Y02 No frame over 50 ms under heavy combat
  - Add `npm run bench:combat`, based on `scripts/bench-combat.mjs`: a 10 s autopilot race at 1920x1080 with an
    explosion, a shot and a mine every 400 ms. It writes `.run/bench-combat.json` with `maxFrameMs`, `p99Ms` and
    `slowFrames`.
  - Make the slow-frame log name gameplay events of that frame: explosions started, shots, mines, wrecks,
    respawns, pool growth, materials or lights added to the scene. Drop the per-particle names.
  - Find and fix the cause. Pools must never grow during a race: size them for the worst case, or reuse the
    oldest item when full. Wrecks and respawns reuse meshes. Nothing compiles a shader after `renderer.compile()`;
    count programs with `renderer.gl.info.programs.length` before and after the run and save both numbers.
  Done when: `npm run bench:combat` writes `maxFrameMs` under 50 and `slowFrames: []`, the program count does not
    change during the run, `npm run bench` still writes `slowFrames: []`, and STATE.md quotes both files.

- [x] Y03 Verify stays green
  Done when: `npm run verify` passes twice in a row, and STATE.md quotes the last lines of both runs.

## Coverage pass (Review 6): no unchecked data, a map of what is missing

- [x] Z01 AI stats are fully pinned
  - The AI test in `tests/fidelity.test.ts` compares the whole `stats` object of Rip, Shred and the boss with
    `computeCarPhysics(zero skills, model, { armor: champ.upgrades.armor })`, for armor levels 0 to 3.
  Done when: the test passes, and it fails when you set any one AI skill to 1 with no comment (paste that
  failing output in STATE.md, then revert).

- [x] Z02 Every citation form is checked
  - The checker treats `line N`, `lines N-M` and `docs/RESEARCH.md line N` in a `//` comment the same way.
    JSDoc blocks stay skipped.
  - Every numeric or string value in `src/sim/roster.ts`, `catalog.ts`, `championship.ts` and `carStats.ts`
    carries a citation or `// unknown: RESEARCH has no data`. Add a test that fails on a bare value in those
    data tables.
  Done when: `npx vitest run tests/fidelity.test.ts` passes, and two negative tests fail as expected: Rookie set
  to `'nho'` under its short citation, and a bare `accel: 2` on Rip.

- [x] Z03 Coverage map of the reference
  - Write `docs/COVERAGE.md`: one row per `###` subsection of `docs/RESEARCH.md` sections 1 to 8. Columns:
    subsection, status (`done`, `partial`, `missing`, `out of scope`), what is missing in one line, and the test
    or e2e that proves the `done` part.
  - `partial` and `missing` rows name the RESEARCH.md lines that describe the missing part. Do not guess:
    open the code and check.
  - Add a test that fails when a `###` heading of RESEARCH.md sections 1 to 8 has no row.
  Done when: the test passes and every `done` row names a test that exists.

- [x] Z04 Verify stays green
  Done when: `npm run verify` passes twice in a row, and STATE.md quotes the last lines of both runs.

## Honesty pass (Review 7): the coverage map tells the truth, the core rules work

- [x] AA01 Coverage rows name a test case
  - Each `done` or `partial` row in `docs/COVERAGE.md` names one or more test CASES (`file > it title`), and each
    named case asserts the behaviour of the cited RESEARCH lines. `tests/coverage.test.ts` checks that every named
    case exists in that file.
  - Re-audit all 37 rows by opening the code. Every row in Review 7 becomes `partial` or `missing` until fixed.
  Done when: the coverage test passes, and it fails when a row names a case that does not exist.

- [x] AA02 Charges refill at every lap
  - Line 449: all charges (forward, drop, boost) go back to the bought amount at the end of every lap, for every
    car. Remove the +1 charge on a kill (combat.ts:187). The kill pays $1,000 only (line 500).
  Done when: a unit test empties all three charges, crosses the line, and finds them full again. A second test
  shows a kill adds no charge.

- [x] AA03 Ramming and falling damage
  - Line 496: a car-to-car hit damages both cars, more for harder hits. Line 497: falling off the track damages
    the car. Use tuned values marked `// tuned: RESEARCH line N, no number given`. Teach the citation guard to
    accept that marker.
  Done when: unit tests show a hard ram costs more armor than a soft one, both cars lose armor, and a fall costs
  armor. `npm run bench:combat` still writes `slowFrames: []`.

- [x] AA04 Start phrase and missing characters
  - Line 574: Larry says one of the two start phrases when the race starts. Line 413: Floyd's screen shows a hint.
    Line 411: Fast Eddie's screen can repaint the car. Write any new text in your own words; RESEARCH only lists
    the feature.
  Done when: tests show the start phrase event, and `e2e/screens.spec.ts` checks the hint and the repaint.

- [x] AA05 Verify stays green
  Done when: `npm run verify` passes twice in a row, and STATE.md quotes the last lines of both runs.

## Visual & Sensory Overhaul Pass (AB01-AB07): 2025 look faithful to Rock n' Roll Racing (1993)

- [ ] AB01 PBR procedural textures, contact shadows, and environmental depth
  - Add cached procedural PBR texture generator (`src/render/textures.ts`, pre-built at boot, zero runtime GC) with
    albedo, bump/normal, and roughness maps for all 6 planets (Chem VI dark riveted metal + glowing red grid,
    Drakonis alien slate, Bogmire wet mud, New Mojave cracked desert tarmac, Nho fractured ice, Inferno scorched
    obsidian) and plateau cliff walls.
  - Add soft contact shadow planes under every car (scaling/fading with jump height), PMREM/environment specular
    reflections, and deep below-plateau terrain/horizon scenery so tracks never float in an empty black void.
  - Fix the start-grid outer-rail clipping on car 4 (`4TH`) so all 4 cars sit cleanly inside the curbs.
  Done when: `npm run verify` passes (all 6 planet kits, `probe.spec.ts`, `refChem6.spec.ts` green), visual review
  of `.run/shots/latest-kit-chem6.png` and `latest-kit-inferno.png` confirms textured surfaces, contact shadows,
  and no rail clipping, and `npm run bench:combat` writes `slowFrames: []`.

- [ ] AB02 High-detail sculpted car models and mounted weapons
  - Upgrade all 5 vehicles (Dirt Devil, Marauder, Air Blade, Battle Trak, Havac) in `src/render/carModels.ts` and
    `src/render/monsterTruck.ts` (splitting into helper modules under 400 lines as needed) from primitive boxes to
    multi-part sculpted silhouettes with `MeshPhysicalMaterial` clearcoat, canvas livery/grill/rivet textures,
    wheel arches, deep-dish rims with treaded tires, visible coil-over suspension struts, chrome bumpers, twin
    exhausts, tinted cockpit with visible driver helmet, and mounted weapon pods.
  Done when: `npx playwright test e2e/showroom.spec.ts e2e/refChem6.spec.ts` passes, visual review of
  `.run/shots/latest-showroom.png` and `.run/shots/latest-screen-dealer.png` confirms sculpted metallic vehicles,
  and `npm run verify` passes.

- [ ] AB03 Visual suspension physics, chassis roll/pitch, and pooled skid marks
  - Keep `src/sim/` pure and deterministic; add a visual-physics presentation layer (`src/render/carPhysicsFx.ts`)
    driven by sim deltas: chassis pitch on throttle/brake/boost, body roll in corners, spring-damper suspension
    compression on jump landings and hits, spinning/steering wheels, and pooled zero-GC skid marks on hard drifts.
  Done when: unit test proves roll/pitch/compression response without mutating `src/sim/`, `npm run bench:combat`
  writes `slowFrames: []` with `programsAfter === programsBefore`, and `npm run verify` passes.

- [ ] AB04 Full-screen illustrated 16-bit menus and high-detail portraits
  - Generate original 16-bit heavy-metal sci-fi artwork (stored in `public/assets/art/`, catalogued in
    `docs/ASSETS.md`): portraits for all 7 drivers, twin rivals (Rip, Shred), and 3 NPCs (Fast Eddie, Gordo,
    Captain Floyd Braddock), plus full-screen illustrated backdrops for Title, Hub, Dealer ("The Claw"), Gordo's
    Shop, Bay 2 Space Limo hangar, and Space Travel.
  - Upgrade `src/ui/screens.ts`, `src/ui/dealerView.ts`, and `src/ui/shopView.ts` from centered modals on black
    void to full-viewport 16-bit arcade screens while keeping all existing locators and flows intact.
  Done when: `npx playwright test e2e/screens.spec.ts e2e/progression.spec.ts e2e/championship.spec.ts` passes,
  all menu screenshots fill the viewport with cohesive art, and `docs/ASSETS.md` lists every asset.

- [ ] AB05 Arcade HUD polish and combat/impact visual juice
  - Polish in-race HUD (`src/ui/hud.ts`) with crisp beveled 16-bit weapon icons and pulsing low-armor warnings
    matching `docs/ART-TARGET.md`.
  - Upgrade pooled combat FX (`src/render/combatFx.ts`, `src/render/particles.ts`): glowing plasma bolts with
    trails, shockwave explosion rings, hazard splash droplets, and dynamic exhaust nitro flames.
  Done when: `npx playwright test e2e/hud.spec.ts e2e/raceCombat.spec.ts e2e/polish.spec.ts` passes, visual review
  of `.run/shots/latest-hud-combat.png` and `.run/shots/latest-polish.png` confirms the upgrade, and
  `npm run bench:combat` writes `slowFrames: []`.

- [ ] AB06 Punchy heavy-metal audio and arena announcer overhaul
  - Upgrade `src/audio/synthMusic.ts` to multi-channel 16-bit heavy-metal riffs (distorted palm-muted power chords,
    punchy drum kit, bassline, lead melodies) with distinct race and menu energy.
  - Upgrade `src/audio/voiceSynth.ts` and `src/audio/sfx.ts` with clearer stadium-PA announcer vocalization,
    RPM-linked multi-harmonic engine + gear shifts, drift tire screech, and metallic ramming crunch.
  Done when: `npx vitest run tests/audio.test.ts` passes with coverage for the upgraded music/SFX/announcer
  without touching `window.speechSynthesis`, and `npm run verify` passes.

- [ ] AB07 Final visual audit and double-green verification
  - Run `npm run bench:combat` (`slowFrames: []`, `programsBefore === programsAfter`) and `npm run verify` twice
    in a row; visually verify final screenshots and record both verify runs in `docs/STATE.md`.
  Done when: `npm run verify` passes twice in a row and `docs/STATE.md` quotes the last lines of both runs.
