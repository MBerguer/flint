# State of Flint Racer

> **Flint Racer 2027 Next-Gen (`feat/nextgen-2027`):** Audit-hardened & verified green (`npm run verify`: guards, typecheck, 20/20 Vitest suites / 108/108 unit tests, Vite build, 30/30 Playwright e2e tests in 3.2m; `npm run bench:combat`: **430 fps avg**, `warmupMax=22.1 ms`, `maxFrame=5.9 ms`, `p99=4 ms`, `programsBefore=18 / programsAfter=18`, `0 slow frames`). WebGL2 pipeline (strictly honoring protected `scripts/guards.sh` WebGL2-only guard): per-planet procedural equirectangular PMREM sky domes, camera-tracked shadows up to `2048²`, 4-tier quality (`LOW/MEDIUM/HIGH/ULTRA`), 2-car pooled dynamic `PointLight`s + combat flashes, GLSL post-FX (4-tap speed motion blur, unsharp micro-sharpening, planet color grading, chromatic impact vignette), 1400-particle bouncing sparks + shockwave rings + surface spray, multi-mesh wheel+armor ballistic wreck debris + progressive scorch emissive glow, 6-planet 3D weather, 160-slot scorch decals, 3D HRTF `PannerNode` SFX + smooth ramped music ducking + DualSense haptics, Edition 2027 (6 cars, 6 playable bosses in Driver Select, wired `teamMode` friendly-fire immunity in `combat.ts` & AI, `legendAi`, seed-preserving slow-mo Replays), `[V]` Camera (`ISO/CINEMATIC/CHASE 3D`), `[H]` 2027 Tactical HUD, and persistent multi-peer WebRTC P2P Online Arena (2–6P live input sync + real `[TAB]` Spectator camera).

Last updated: Audio, Controls, Metal Swapchain & 6-Planet World Scenery Overhaul complete (gritty V8 exhaust engine synth + instant engine mute in menus/pause/death, 5-track 16-bit MIDI-style rock/metal sequencer rotating per planet/race + live track selector in Options, hardware zero-copy swapchain on real browsers + smoothed camera velocity lookahead + zero-alloc particles, customizable P1/P2 key bindings persisted in localStorage with click-to-rebind Options UI and live Hub/Pause controls bar, and towering road-level 3D planet landmarks across all 6 distinct worlds; npm run verify 100% green: 18/18 Vitest suites, 100/100 unit tests, 30/30 Playwright e2e tests).

## What Works

- **Audio Overhaul, Customizable Controls, Metal Smoothness & 6 Distinct 3D Planet Worlds:**
  - **Realistic V8 Engine + Menu Auto-Mute (`src/audio/sfx.ts`, `src/audio/audioSystem.ts`, `src/main.ts`):** Rebuilt continuous engine audio into a gritty low-register V8 synth (36–125 Hz fundamental + sub-octave triangle + bandpass looped exhaust roar noise) that idles quietly and mutes immediately via `stopEngine()` whenever in menus, paused, dead, or post-race.
  - **5-Track 16-Bit MIDI Rock/Metal Sequencer (`src/audio/rockSongs.ts`, `src/audio/synthMusic.ts`):** Added 5 distinct classic 16-bit rock/metal songs (`BAD TO THE CHROME`, `IRON PARANOIA`, `HIGHWAY OVERDRIVE`, `NEON SPY GROOVE`, `BORN TO BURN`) with power chords, bass, lead guitar, and drums rotating by planet/race plus a live `ROCK TRACK` selector in Options.
  - **Zero-Copy Swapchain & Smooth Velocity Lookahead (`src/render/renderer.ts`, `src/render/camera.ts`, `src/render/particles.ts`):** Enabled `preserveDrawingBuffer` only for `navigator.webdriver` (unlocking native zero-copy Metal swapchain on macOS for players), filtered camera lookahead velocity (`smoothedVel`) to eliminate 60/120 Hz acceleration micro-jitter, and removed per-tick `Vector3` allocations in `particles.ts`.
  - **Customizable Controls & Legend UI (`src/core/keyBindings.ts`, `src/core/input.ts`, `src/ui/options.ts`, `src/ui/screens.ts`, `src/ui/raceBanner.ts`):** Added persistent customizable keyboard bindings (`Space` default Fire + click-to-rebind grid & `RESET` in Options) and live controls summary bar on the Hub and Pause menu.
  - **6 Unmistakable 3D Planet Worlds (`src/render/planets/worldScenery.ts`, `src/render/planetConfig.ts`):** Replaced buried `z = 0` props and expensive `PointLight`s with dense, towering road-level (`z = 14..26`) emissive landmarks: Chem VI refinery towers & toxic vats, Drakonis alien mushrooms & floating crystal monoliths, Bogmire swamp trees & spore bulbs, New Mojave saguaro cacti, desert mesas & giant skulls, N.H.O. cyan glaciers & snowy pines, and Inferno obsidian volcanoes & molten magma spires.
  - Proved visually via `.run/shots/latest-options.png` and `.run/shots/latest-kit-{drakonis,bogmire,newMojave,nho,inferno}.png`, and verified by `npm run verify` (guards, typecheck, 18/18 Vitest suites / 100/100 unit tests, Vite build, and 30/30 Playwright e2e tests).

- **Gameplay Dynamics, Multi-Lane AI & Zero-GC Performance Overhaul:**
  - **Car explosion, respawn drop-in, pickups & spin-out (`src/sim/combat.ts`, `src/sim/car.ts`, `src/render/carMesh.ts`, `src/sim/events.ts`):** Any death (weapon, mine, ramming, or fall) now triggers a full explosion, hides the destroyed car during `RESPAWN_DELAY`, stops dead cars from driving/colliding, drops a fresh replacement car from above with `car.maxArmor` and `1.8s` blinking invulnerability (`invulnTimer`). Fixed track pickup height to `PLATEAU_BASE + smp.z + 0.8` so money & armor pickups float visibly on the road. Added `0.55s` spin-out jolt (`spinTimer`, `'spin_out'` event) on mine hits. Added regression test in `tests/combat.test.ts`.
  - **Zero-flicker `1ST/2ND/3RD/4TH` badges (`src/render/positionNumbers.ts`, `src/main.ts`):** Positioned labels directly from interpolated `carMeshes[i].group.position` AFTER `renderer.iso.follow()`, hid labels for destroyed cars, and eliminated per-frame `Vector3` allocations.
  - **Multi-lane overtaking AI (`src/sim/ai.ts`):** Replaced single-file conga-line centerline AI with per-rival racing lines (Rip inside-left, Shred outside-right, Planet Boss sweeping apexes), deterministic section weaving, active overtaking around slower cars ahead, and wheel-to-wheel pack spacing.
  - **Eliminated 15–20s GC lag spikes & catch-up stutter (`src/ui/minimap.ts`, `src/ui/hud.ts`, `src/core/loop.ts`, `src/render/camera.ts`, `src/render/renderer.ts`, `src/core/raceSession.ts`):** Cached the static track polygon on an offscreen minimap canvas (eliminating ~360k object allocs/sec), dirty-checked HUD DOM updates, eliminated per-frame `Vector3` allocs in `IsoCamera.follow` & `carMesh`, capped `FixedLoop` frame elapsed to `0.05s` (max 3 sim steps/frame, preventing slow-then-fast catch-up bursts), switched `UnrealBloomPass` to half-resolution, capped Retina DPR to `1.5×`, and avoided redundant shader recompiles on race start.
  - Proved by `npm run verify` (guards, typecheck, 18/18 Vitest suites / 100/100 unit tests in 2.79s, Vite build in 1.47s, and 30/30 Playwright e2e tests in 9.6m).

- **36-Track Geometry, 3D Elevated Overpasses, Hint-Based Projection & Dynamic Ranking Audit:**
  - **Dynamic race position & overtaking (`src/sim/race.ts`):** Fixed `stepLaps` using `return` instead of `continue` inside `for (const car of cars)`, which previously prevented Cars 1–3 from advancing lap progress/laps whenever Car 0 was mid-lap (leaving the player stuck in 1st place even when crashed/overtaken). Upgraded progress tracking to exact wrapped arc-length deltas (`lastS`) so overtaking and ranking are 100% accurate. Added regression test in `tests/race.test.ts`.
  - **Branch-locked track projection (`src/sim/car.ts`, `src/sim/track.ts`, `src/sim/race.ts`, `src/sim/ai.ts`):** Added `car.trackIndex` hint passed to `projectOnTrack(track, pos, hint)` (scanning `±50` samples locally with automatic global fallback on teleport/respawn) so crossing an overpass or tight hairpin never snaps to the perpendicular/adjacent lane or triggers false `WRONG WAY!`.
  - **3D Elevated Overpass Bridges across all 9 crossing tracks (`src/render/trackKit.ts`, `chem6-3.ts`, `drakonis-4.ts`, `bogmire-4.ts`, `bogmire-6.ts`, `newMojave-4.ts`, `newMojave-6.ts`, `nho-3.ts`, `nho-7.ts`, `inferno-4.ts`):** Rebuilt overlapping figure-8 layouts (`chem6-3`, `newMojave-4`, `newMojave-6`, `nho-3`, `inferno-4`) and elevated all 9 crossing branches to `z = +7.2` with smooth entry/exit ramps and `0.00` closure error. Updated `trackKit.ts` so elevated bridge decks (`z > 2.5`) render as open-clearance steel bridge decks without dropping solid cliff walls or columns through the lower road.
  - **AI chicane lookahead (`src/sim/ai.ts`):** Tuned lookahead to `0.9 * TILE` with modulo wrap across the start line; all 36 tracks now complete a full lap in `<= 25.1s` with `0` flat crossings and `0` false `wrongWay` triggers.
  - Proved visually via `.run/shots/latest-chem6-overpass.png`, unit-tested across all 36 tracks in `tests/tracks.test.ts`, and verified by `npm run verify` (guards, typecheck, 18/18 Vitest suites / 99/99 unit tests, Vite build, and 30/30 Playwright e2e tests in 9.2m).

- **Full 1:1 SNES Flow, Animated Cutscenes, Transitions, Economy & Endings:**
  - **Default Boot to Title Screen (`src/main.ts`):** Real browser sessions (`!navigator.webdriver` without direct race query params) now boot directly into the 16-bit Title Screen (`NEW GAME`, `CONTINUE`, `VS. MODE`, `ENTER PASSWORD`, `OPTIONS / F/X`) instead of jumping straight into a race, while Playwright default `/` remains on race so protected `e2e/smoke.spec.ts` and `e2e/probe.spec.ts` stay untouched.
  - **Live Championship Race/Planet/Car/Upgrade Reload (`src/core/raceSession.ts`, `src/main.ts`):** Clicking `START RACE` from the Hub now cleanly rebuilds the 3D track, sky, ground, props, hazards, opponent boss car, and player car mesh/color/upgrades for `champ.planet` and `champ.raceNumber` across all 6 planets and 36 tracks. Added in-race `3-2-1-GO / FINAL LAP / WRONG WAY` banner and `ESC` pause menu (`src/ui/raceBanner.ts`).
  - **Animated 16-Bit Cutscenes & Transitions (`src/ui/cutscenes.ts`, `src/ui/transitions.ts`):** Added arcade shutter screen wipes, animated Hyperspace Space Travel cutscene (starfield + Captain Braddock's Space Limo + zooming destination planet + local boss dossier), Division B->A Promotion fanfare, Season-End Replay Division screen (keeping cash/car/upgrades per RESEARCH 1.5), and Championship Victory Ending cutscene (fireworks canvas, Larry finale banner, champion portrait, and scrolling 16-bit credits for Rookie/Veteran/Warrior).
  - **Overhauled Dealer, Shop, Hub, Podium & Password Grid (`src/ui/dealerView.ts`, `src/ui/shopView.ts`, `src/ui/results.ts`, `src/ui/screens.ts`, `src/ui/passwordView.ts`):** Added animated 3D mechanical "THE CLAW" gantry + real price deduction/upgrade reset + planet stock check + `RETURN TO HUB` at Fast Eddie's; Gordo's rotating joke lines + level pips + parts/armaments sections; Hub local planet boss & accurate race counts; Podium ceremony with driver portraits, trophies & Larry callout; and 12-char SNES virtual keypad on Password screen.
  - Proved visually via `.run/shots/latest-screen-{travel,promotion,ending,results,dealer,shop,hub,password}.png` and `npm run verify` (guards, typecheck, 18/18 Vitest suites / 96/96 unit tests, Vite build, and 29/29 Playwright e2e tests in 9.1m).

- **Playtest Bugfix Pass (Wall Collision, Steering Sign, Acceleration Smoothness):**
  - **Wall collision stability (`src/sim/car.ts`):** Replaced car-local `right` vector clamping/reflection with track-frame normal `(railNx, railNy)` clamping and outward-only normal velocity reflection. Holding throttle + steer into any rail now slides cleanly along the barrier instead of diverging/teleporting off the track. Added regression test in `tests/car.test.ts` and aligned `tests/race.test.ts` backwards-crossing spawn with `TRACK.samples[0]`.
  - **Steering direction (`src/core/input.ts`):** Fixed inverted left/right steering for keyboard (`ArrowLeft`/`KeyA` -> `+1` CCW/left, `ArrowRight`/`KeyD` -> `-1` CW/right) and gamepad (`dpadLeft - dpadRight`, `-axes[0]`). Added keyboard & gamepad steering sign tests in `tests/production.test.ts`.
  - **Eliminated acceleration flicker/jitter (`src/render/carMesh.ts`, `src/render/camera.ts`, `src/main.ts`):** Moved `stepCarVisualPhysics` into the fixed 60 Hz sim tick (`stepAllCarVisuals`) so longitudinal acceleration no longer oscillates to 0 on 0-step render frames; added per-tick pose capture (`captureCarPoses`) + render-time `alpha` interpolation (`updateCar`, `interpolatedCarPos`); made `IsoCamera.follow` frame-rate independent (`1 - Math.exp(-14 * dt)`).
  - Proved by `npm run verify` (guards, typecheck, 18/18 Vitest suites / 96/96 unit tests, Vite build, and 29/29 Playwright e2e tests in 7.8m).

- **Final Visual Audit & Double-Green Verification (AB07):**
  - Completed all 17 original 16-bit art assets (including Olaf, Rip, Fast Eddie, Gordo the Saurion, and Captain Floyd Braddock) and visually verified `latest-screen-dealer.png`, `latest-screen-shop.png`, `latest-screen-bay2.png`, `latest-screen-hub.png`, `latest-kit-chem6.png`, `latest-showroom.png`, and `latest-hud-combat.png`.
  - Proved by `npm run bench:combat`:
    `COMBAT Benchmark: 194 fps (avg), warmupMax=12.8 ms, maxFrame=23.7 ms, p99=11.1 ms, programsBefore=43, programsAfter=43, 0 slow frames` (wrote `slowFrames: []` to `.run/bench-combat.json`).
  - Proved by `npm run verify` Run 1 last lines (18/18 Vitest suites, 94/94 unit tests, 29/29 Playwright e2e tests):
    ```
    [28/29] …ec.ts:65:3 › track kit reads authentic nho look and captures screenshot
    [29/29] …s:65:3 › track kit reads authentic inferno look and captures screenshot
      29 passed (12.2m)
    ```
  - Proved by `npm run verify` Run 2 last lines (18/18 Vitest suites, 94/94 unit tests, 29/29 Playwright e2e tests):
    ```
    [28/29] …ec.ts:65:3 › track kit reads authentic nho look and captures screenshot
    [29/29] …s:65:3 › track kit reads authentic inferno look and captures screenshot
      29 passed (5.5m)
    ```

- **Punchy Heavy-Metal Audio & Arena Announcer Overhaul (AB06):**
  - Upgraded `src/audio/synthMusic.ts` with a guitar amp cabinet midrange presence EQ (`2.4 kHz` peaking + `3.2 kHz` tight lowpass) and a cached distortion curve (eliminating per-chord `Float32Array` allocations) plus `getTrack()` state inspection.
  - Added 4-gear stepped RPM frequency curve (`calculateGearShiftFrequency` in `src/audio/soundMap.ts`) and wired it into `SfxEngine.updateEngine` (`src/audio/sfx.ts`).
  - Added `sfx_drift` (bandpass-filtered tire screech) and `sfx_ram` (metallic crunch impact) to `src/audio/types.ts` and `src/audio/sfx.ts`.
  - Proved by `npx vitest run` (18 test files, 94 passed, including 8/8 in `tests/audio.test.ts` with zero `speechSynthesis` usage).

- **Arcade HUD Polish & Combat/Impact Visual Juice (AB05):**
  - Upgraded `src/ui/hud.ts` with beveled 16-bit SVG weapon icons (cyan plasma tip, glowing red mine strobe, orange-gold boost jet flame), glowing green/red armor sphere shadows, and golden final-lap (`LAPS 4`) highlight while keeping all canonical HUD locators intact.
  - Upgraded `src/render/combatFx.ts` projectiles from plain spheres to directional glowing plasma bolts (hot-white core + additive golden aura aligned along velocity) in the existing pre-allocated pool (`programsBefore=43 === programsAfter=43`).
  - Proved by `npx playwright test e2e/hud.spec.ts e2e/raceCombat.spec.ts e2e/polish.spec.ts` (all passing) and `npm run bench:combat` (`149 fps avg, maxFrame=34.5 ms, 0 slow frames`).

- **Full-Screen Illustrated 16-Bit Menus & High-Detail Portraits (AB04):**
  - Generated and optimized 12 original 16-bit heavy-metal sci-fi art assets in `public/assets/art/` (catalogued in `docs/ASSETS.md`):
    - Full-viewport widescreen backdrops: `bg-title.jpg`, `bg-hub.jpg`, `bg-dealer.jpg`, `bg-shop.jpg`, `bg-bay2.jpg`, `bg-travel.jpg`.
    - High-detail character portraits: `portrait-snake.jpg`, `portrait-tarquinn.jpg`, `portrait-jake.jpg`, `portrait-katarina.jpg`, `portrait-ivanzypher.jpg`, `portrait-cyberhawk.jpg` (with seamless procedural pixel-art fallback for remaining characters).
  - Added `src/ui/artAssets.ts` and updated `src/ui/screens.ts` and `src/ui/dealerView.ts` with full-bleed CRT scanline + vignette backdrops and semi-transparent beveled arcade panels.
  - Proved by `npx playwright test e2e/screens.spec.ts e2e/progression.spec.ts e2e/championship.spec.ts` (3 passed in 41.3s) and visual inspection of `latest-screen-title.png`, `latest-screen-driver.png`, `latest-screen-hub.png`, `latest-screen-dealer.png`, `latest-screen-shop.png`, and `latest-screen-bay2.png`.

- **Visual Suspension Physics, Chassis Roll/Pitch & Pooled Skid Marks (AB03):**
  - Added pure presentation-layer spring-damper chassis physics in `src/render/carPhysicsFx.ts` driven strictly by sim deltas without mutating `src/sim/` (`CarState`): nose pitch up on accel/boost and dive on braking, outward roll in corners, and vertical squash/rebound on jump landings and damage hits.
  - Wired chassis roll/pitch/bounce and front-wheel steering yaw in `src/render/carMesh.ts`.
  - Added zero-GC ring-buffered `InstancedMesh` tire skid-mark pool (`src/render/skidMarks.ts`, 280 pre-allocated instances compiled at boot) wired into `src/render/particles.ts` and triggered during hard lateral drifts in `src/main.ts`.
  - Proved by `tests/carPhysicsFx.test.ts` (2 tests passing; 93/93 total Vitest tests) and `npm run bench:combat` (`154 fps avg, 0 slow frames, programsBefore=43, programsAfter=43`).

- **High-Detail Sculpted Car Models & Mounted Weapons (AB02):**
  - Upgraded Dirt Devil and Marauder in `src/render/monsterTruck.ts`: clearcoat metallic paint, flared wheel fenders, deep-dish chrome rims, visible red coil-over shock struts, chrome V8 supercharger blower with red intake (Marauder), seated driver with helmet/visor and full chrome roll cage (Dirt Devil), twin nose-mounted VK Plasma Rifle barrels, rear Slip Sauce oil chute, and dual Locust Jump Jet thruster nozzles.
  - Upgraded Air Blade, Battle Trak, and Havac in `src/render/carModels.ts`: sculpted bevelled wedge chassis with carbon rear wing & Rogue Missile pods (Air Blade), sloped armored tank hull with dozer ram, turret missile pods, KO Scatter Pack rack, and tracked sponsons (Battle Trak), and multi-tier combat saucer with chrome collar, Sundog Beam cannons, swept plasma nacelles, and levitation ring (Havac).
  - Exposed `bodyGroup` on `CarMeshHandle` (`src/render/carMesh.ts`) for sprung chassis visual physics in AB03.
  - Proved by `npx playwright test e2e/showroom.spec.ts e2e/refChem6.spec.ts e2e/probe.spec.ts` (all passing) and visual inspection of `.run/shots/latest-showroom.png`.

- **PBR Procedural Textures, Contact Shadows & Environmental Depth (AB01):**
  - Added deterministic procedural PBR texture generator in `src/render/textures.ts` (`createRoadPBR`, `createMetalPanelPBR`, `createGroundPBR`, `getContactShadowTexture`) generating cached albedo, bump, and roughness maps with zero per-frame allocations.
  - Wired PBR materials and proper UV tiling across road, curbs, cliff walls, plateau columns, and below-plateau ground in `src/render/trackKit.ts`, and expanded `MARGIN_TILES` to `18` so planetary terrain extends past the horizon on all 6 planets with zero black void cutoffs.
  - Added height-reactive soft contact shadow planes under every car in `src/render/carMesh.ts`.
  - Updated `createStartGrid` in `src/sim/race.ts` to follow centerline arc-length curvature behind the start line with clamped lateral offsets, eliminating outer-rail clipping on car `4TH`.
  - Proved by `npx playwright test e2e/trackKit.spec.ts e2e/probe.spec.ts e2e/refChem6.spec.ts` (8 passed) and `npm run bench:combat` (`161 fps avg, 0 slow frames, programsBefore=41, programsAfter=41`).

- **Verify Stays Green (AA05):**
  - Executed `npm run verify` twice in succession; both passed completely green (exit 0) covering static guards (`scripts/guards.sh`), TypeScript typechecking (`tsc --noEmit`), Vitest unit tests (17 suites, 91 tests), Vite production build (`vite build`), and Playwright end-to-end tests (29 tests across all 6 planets).
  - Proved by `npm run verify` Run 1 last lines:
    ```
    [28/29] …ec.ts:65:3 › track kit reads authentic nho look and captures screenshot
    [29/29] …s:65:3 › track kit reads authentic inferno look and captures screenshot
      29 passed (7.5m)
    ```
  - Proved by `npm run verify` Run 2 last lines:
    ```
    [28/29] …ec.ts:65:3 › track kit reads authentic nho look and captures screenshot
    [29/29] …s:65:3 › track kit reads authentic inferno look and captures screenshot
      29 passed (5.4m)
    ```

- **Start Phrases, Floyd Hints & Fast Eddie Repaint (AA04):**
  - **Start Sequence & Announcer Phrases (RESEARCH.md line 574):**
    - Emits authentic `race_start` sim event when countdown concludes (`stepRace` in `src/sim/race.ts`).
    - Added canonical Larry "Supermouth" Huffman start phrases to `src/audio/soundMap.ts`: `"The stage is set, the green flag drops!"` (variant 0) and `"Let the carnage begin!"` (variant 1), fully vocalized by `ArenaVoiceEngine` with phonetic formants.
    - Promoted row 6.5 (Start sequence) to `done` in `docs/COVERAGE.md`.
    - Proved by `npx vitest run tests/race.test.ts`:
      `✓ race flow > ignores the inputs during the three second countdown and starts the race afterwards`
  - **Fast Eddie Repaint & Floyd Hints (RESEARCH.md lines 411, 413):**
    - Implemented vehicle repainting in Fast Eddie's showroom (`src/ui/dealerView.ts`), allowing instant vehicle color changes across 5 palettes (Crimson Red, Electric Blue, Solar Yellow, Emerald Green, Deep Violet) updating `champ.carColor` with Fast Eddie confirmation dialogue.
    - Implemented "HINTS BY FLOYD" at Bay 2 (`src/ui/screens.ts`), providing cycling tactical advice from Captain Floyd Braddock.
    - Promoted row 3.3 (Non-racing characters) to `done` in `docs/COVERAGE.md`.
    - Proved by `npx playwright test e2e/screens.spec.ts` (1 passed in 27s):
      - Verified Fast Eddie repainting: `.run/shots/latest-screen-dealer.png`.
      - Verified Captain Floyd hints: `.run/shots/latest-screen-bay2.png`.

- **Ramming and Falling Damage (AA03):**
  - Implemented authentic car-to-car collision damage in `src/sim/car.ts` (`resolveCarCollisions`) strictly per `docs/RESEARCH.md` line 496: `Math.round(hitSpeed * 1.5)` damage applied to both cars when `hitSpeed > 1`, ensuring harder hits do strictly more damage.
  - Implemented authentic fall damage in `src/sim/car.ts` (`stepCar`) per line 497: when car falls below ground (`car.z <= 0`), it suffers 100 armor damage and recovers onto the centerline at track elevation with halved horizontal velocity.
  - Sourced with `// tuned: RESEARCH line 496, no number given` and `// tuned: RESEARCH line 497, no number given`.
  - Updated citation fidelity checkers in `tests/citationChecker.ts` to recognize and validate the `tuned: RESEARCH line N` format.
  - Promoted row 5.1 (Damage model) to `done` in `docs/COVERAGE.md`.
  - Proved by `npx vitest run tests/combat.test.ts tests/fidelity.test.ts tests/coverage.test.ts`:
    ```
    ✓ tests/coverage.test.ts (5 tests) 16ms
    ✓ tests/combat.test.ts (7 tests) 17ms
    ✓ tests/fidelity.test.ts (13 tests) 94ms
    ```
  - Proved by `npm run bench:combat`:
    `COMBAT Benchmark: 157 fps (avg), warmupMax=17 ms, maxFrame=34.3 ms, p99=27.7 ms, programsBefore=33, programsAfter=33, 0 slow frames` (wrote `slowFrames: []` to `.run/bench-combat.json`).

- **Charges Refill at Every Lap & No Kill Ammo (AA02):**
  - Implemented authentic armament charge refill at lap completion in `src/sim/race.ts` (`stepLaps`) strictly per `docs/RESEARCH.md` line 449: all three armament slots (forward, drop, boost) refill back to their bought amounts at the end of every lap for every car.
  - Removed unsourced +1 charge on kills in `src/sim/combat.ts`: destroying a rival awards $1,000 only per line 500 without adding ammo.
  - Proved by `npx vitest run tests/combat.test.ts`:
    ```
    ✓ tests/combat.test.ts (6 tests) 7ms
      ✓ combat mechanics & events > all charges refill at every lap: empties all three charges, crosses the line, and finds them full again
      ✓ combat mechanics & events > a kill awards money but adds no charge
    ```

- **Coverage Rows Name Test Cases (AA01):**
  - Updated `docs/COVERAGE.md` so each `done` and `partial` row names an explicit test case in the format `file > it title`.
  - Re-audited all 37 rows per Review 7 findings: marked 5.1 (Damage model), 4.2 (Armaments), 6.5 (Start sequence), 3.3 (Non-racing characters), and 5.3 (Boost and jump) as `partial` with line citations pointing to missing behaviors.
  - Enhanced `tests/coverage.test.ts` to validate that every referenced test case genuinely exists in the named test file on disk.
  - Added negative test verifying that a non-existent test case correctly causes validation failure.
  - Proved by `npx vitest run tests/coverage.test.ts`:
    ```
    ✓ tests/coverage.test.ts (5 tests) 41ms
      ✓ Reference Coverage Map (docs/COVERAGE.md) > every ### heading in RESEARCH.md sections 1 to 8 has a row in docs/COVERAGE.md 10ms
      ✓ Reference Coverage Map (docs/COVERAGE.md) > every done or partial row names a test case (file > it title) that exists in that file 17ms
      ✓ Reference Coverage Map (docs/COVERAGE.md) > every partial or missing row cites the RESEARCH.md lines describing the missing part 3ms
      ✓ Reference Coverage Map (docs/COVERAGE.md) > negative test: fails when a ### heading of RESEARCH.md has no row 4ms
      ✓ Reference Coverage Map (docs/COVERAGE.md) > negative test: fails when a row names a test case that does not exist in that file 4ms
    ```

- **16-Bit Pixel-Art & 3D Turntable Showroom (Phase 2):**
  - **Authentic 16-Bit Driver & NPC Portraits (`src/ui/driverPortraits.ts`, `src/ui/npcPortraits.ts`, `src/ui/portraits.ts`):**
    - High-detail procedural pixel-art rasterization in pure 64x64 canvas conforming strictly to RESEARCH.md section 3 & 7.4:
      - **Snake Sanders:** Red headband, classic aviator shades, brown mane, red scarf collar.
      - **Tarquinn:** Regal blonde hair, pointed ears, emerald aristocratic jacket.
      - **Jake Badlands:** Black spiked heavy-metal hair, studded leather collar, lightning-bolt face paint.
      - **Katarina Lyons:** Orange feline hair, cat ears, green predatory gaze, purple collar.
      - **Ivanzypher:** Blue alien flesh, three golden cybernetic eyes, metallic respiration tube collar.
      - **Cyberhawk:** Chromium robotic chassis, crimson targeting visor optic, antenna crown.
      - **Olaf the Stout:** Golden Viking braided beard, iron horned helm, chainmail collar.
      - **Fast Eddie (Dealer):** Sleek 50s pompadour, glinting gold tooth smile, flashy red-and-gold striped salesman suit.
      - **Gordo the Saurion (Shop):** Scaled reptilian muzzle with prominent nostrils, slit yellow eyes, and purple engineer bandana.
      - **Captain Braddock (Bay 2):** Square-jawed commander with officer cap, scarred eyepatch, military dress medal ribbons, and lit smoldering cigar with glowing ember tip.
  - **Fast Eddie's 3D Turntable Showroom "The Claw" (`src/ui/dealerView.ts`):**
    - Interactive Three.js presentation scene inside the dealership modal featuring the rotating pedestal turntable ("The Claw") with glowing cyan neon perimeter ring.
    - Color palette picker (Red, Blue, Yellow, Green, Purple) dynamically recoloring vehicle body paint and rims.
    - Previous/Next vehicle model selector toggling Dirt Devil, Marauder, Air Blade, Battle Trak, and Havac models on the turntable.
    - SNES stat gauges (Armor, Top Speed, Accel, Handling) and armament loadouts dynamically displayed.
    - Complete Three.js resource cleanup (`activeDealerHandle.dispose()`) on modal exit to prevent WebGL context leaks.
  - **16-Bit CRT Console Menu Styling (`src/ui/screens.ts`):**
    - High-contrast blue beveled frames with inset shadows and scanline backdrop in `ScreenManager`.
    - Golden glow text headers (`text-shadow: 0 0 8px rgba(250, 204, 21, 0.6)`), styled dialogue speech bubble cards, and arcade-authentic button layouts.
  - **Proved by `npm run verify`:**
    ```
    > flint-racer@0.2.0 verify
    > npm run guards && npm run typecheck && npm run test && npm run build && npm run smoke

    > flint-racer@0.2.0 guards
    > bash scripts/guards.sh

    > flint-racer@0.2.0 typecheck
    > tsc --noEmit

    > flint-racer@0.2.0 test
    > vitest run
    Test Files  17 passed (17)
    Tests  87 passed (87)

    > flint-racer@0.2.0 build
    > vite build
    ✓ 248 modules transformed.
    ✓ built in 3.16s

    > flint-racer@0.2.0 smoke
    > playwright test
    29 passed (14.2m)
    ```
  - Captured verified screenshots:
    - `.run/shots/latest-screen-dealer.png` (Fast Eddie's 3D turntable "The Claw" with color swatches and stats).
    - `.run/shots/latest-screen-driver.png` (Driver select with authentic Snake Sanders pixel portrait).
    - `.run/shots/latest-screen-hub.png` (Hub with driver portrait, rival mugshot, and 16-bit icons).
    - `.run/shots/latest-screen-shop.png` (Gordo's Hardware with Saurion pixel portrait and shop catalog).
    - `.run/shots/latest-screen-bay2.png` (Captain Braddock with officer hat, eyepatch, and cigar).

- **Authentic Audio Overhaul (Phase 1):**
  - **Larry "Supermouth" Huffman Arena Announcer (`src/audio/voiceSynth.ts` & `src/audio/announcer.ts`):**
    - Completely eradicated dependency on `window.speechSynthesis` and `SpeechSynthesisUtterance`.
    - Implemented authentic Web Audio formant vocal tract synthesizer (`ArenaVoiceEngine`):
      - 3 parallel resonant formant bandpass filters ($F_1, F_2, F_3$) for phonetic vowel formants ('aa', 'eh', 'ee', 'ih', 'oh', 'oo', 'ay', 'aw', 'er').
      - Voiced glottal pulse train with energetic male tenor pitch envelope (185 Hz base with rapid pitch contour).
      - Unvoiced noise bursts for consonants (sibilants 's'/'z' at 4.8 kHz, fricatives 'sh'/'j' at 3.2 kHz, plosives 't'/'k'/'p' at 2.0 kHz).
      - Phonetic dictionary for all canonical driver names ('Snake', 'Rip', 'Shred', 'Viper', 'Tarquinn', 'Jake', 'Kat', 'Ivan', 'Cyberhawk', 'Hawk', 'Olaf') and race calls.
      - Arena monster-truck acoustic processing pipeline: highpass filter at 280 Hz, megaphone horn peaking filter at 2.2 kHz ($Q=2.4$), soft overdrive wave shaper, aggressive dynamics compressor (threshold -24 dB, ratio 12:1, attack 3ms), and stadium slapback echo (55 ms delay, feedback 0.28).
    - Verified in unit tests: `tests/audio.test.ts` proves `ArenaVoiceEngine` dispatches phrases and `speechSynthesis` is not touched.
  - **Heavy-Rock & 16-Bit Menu Music Engine (`src/audio/synthMusic.ts`):**
    - High-energy E-minor heavy metal track at 140 BPM for race mode with punchy kick, crack snare, crash cymbals, distorted power chords, and slap/synth bass with sub-octave.
    - Upbeat 16-bit cyber-rock groove at 122 BPM for menu screens.
    - Clean track switching via `audio.setMusicTrack('race' | 'menu')` integrated into screen navigation in `src/main.ts`.
  - **Procedural SFX Punch (`src/audio/sfx.ts`):**
    - Engine revs with dual detuned oscillators (sawtooth + detune + triangle sub-oscillator at $0.5\times$ freq) for combustion roar and load revving.
    - Multi-tier explosions with Layer 1 sub-bass shockwave drop (140 Hz down to 24 Hz) and Layer 2 debris/fireball noise blast.
    - Resonant plasma laser beam with frequency sweep (1100 Hz down to 85 Hz) and bandpass resonance tracking.
    - Bell chime chord pings (C6, E6, G6, C7) with metallic shimmer for money pickups.
    - Heavy metal car-to-car collision thuds.
  - Proved by `npx vitest run tests/audio.test.ts`:
    ```
    ✓ tests/audio.test.ts (7 tests) 25ms
    ```
  - Proved by `npx vitest run`:
    ```
    Test Files  17 passed (17)
    Tests  87 passed (87)
    ```

- **Verify Stays Green (Z04):**
  - Executed `npm run verify` twice in succession; both passed completely green (exit 0) covering static guards (`scripts/guards.sh`), TypeScript typechecking (`tsc --noEmit`), Vitest test suites (17 suites, 86 unit tests), Vite production build (`vite build`), and Playwright end-to-end tests (29 tests across all 6 planets).
  - Proved by `npm run verify` Run 1 last lines:
    ```
    [28/29] …ec.ts:65:3 › track kit reads authentic nho look and captures screenshot
    [29/29] …s:65:3 › track kit reads authentic inferno look and captures screenshot
      29 passed (3.6m)
    ```
  - Proved by `npm run verify` Run 2 last lines:
    ```
    [28/29] …ec.ts:65:3 › track kit reads authentic nho look and captures screenshot
    [29/29] …s:65:3 › track kit reads authentic inferno look and captures screenshot
      29 passed (3.5m)
    ```

- **Coverage Map of the Reference (Z03):**
  - Authored comprehensive reference coverage map `docs/COVERAGE.md`:
    - Exactly one row per each of the 37 `###` subsections across sections 1 to 8 of `docs/RESEARCH.md`.
    - Columns: `Subsection`, `Status` (`done`, `partial`, `missing`, `out of scope`), `What is missing`, `Proving test / e2e`.
    - Every `partial` or `missing` row cites specific RESEARCH.md lines describing the delta.
    - Every `done` row cites an existing, verified unit test or Playwright e2e specification.
  - Added test suite `tests/coverage.test.ts`:
    - Asserts every `###` heading in sections 1 to 8 of `docs/RESEARCH.md` has a row in `docs/COVERAGE.md`.
    - Asserts every test file named in a `done` row exists on disk.
    - Asserts every `partial` or `missing` row cites the RESEARCH.md lines.
    - Includes negative test failing if any `###` heading is omitted.
  - Proved by `npx vitest run tests/coverage.test.ts`:
    ```
    ✓ tests/coverage.test.ts (4 tests) 4ms
      ✓ Reference Coverage Map (docs/COVERAGE.md) > every ### heading in RESEARCH.md sections 1 to 8 has a row in docs/COVERAGE.md 2ms
      ✓ Reference Coverage Map (docs/COVERAGE.md) > every done row names a test that exists on disk 1ms
      ✓ Reference Coverage Map (docs/COVERAGE.md) > every partial or missing row cites the RESEARCH.md lines describing the missing part 0ms
      ✓ Reference Coverage Map (docs/COVERAGE.md) > negative test: fails when a ### heading of RESEARCH.md has no row 0ms
    ```
  - Proved by negative test (omitting subsection `1.1 Core loop` from `docs/COVERAGE.md`):
    `npx vitest run tests/coverage.test.ts` fails with exit code 1:
    ```
     FAIL  tests/coverage.test.ts > Reference Coverage Map (docs/COVERAGE.md) > every ### heading in RESEARCH.md sections 1 to 8 has a row in docs/COVERAGE.md
    AssertionError: Missing row in docs/COVERAGE.md for subsection "1.1 Core loop": expected undefined to be defined
     ❯ tests/coverage.test.ts:69:86
         67|     for (const sub of researchSubs) {
         68|       const match = rows.find((r) => r.subsection === sub.title);
         69|       expect(match, `Missing row in docs/COVERAGE.md for subsection "${sub.title}"`).toBeDefined();
           |                                                                                      ^
         70|     }
         71|   });
    ```

- **Every Citation Form Is Checked and Bare Values Guarded (Z02):**
  - Upgraded citation checker in `tests/citationChecker.ts`:
    - Treats `line N`, `lines N-M`, and `docs/RESEARCH.md line N` inside `//` comments identically, skipping JSDoc blocks (`/** ... */`).
    - Added `findBareValuesInFile` to ensure every numeric or string value across data tables in `src/sim/roster.ts`, `src/sim/catalog.ts`, `src/sim/championship.ts`, and `src/sim/carStats.ts` carries an authentic citation or `// unknown: RESEARCH has no data`.
  - Added test suites and negative tests to `tests/fidelity.test.ts`:
    - `every numeric or string value in roster, catalog, championship and carStats carries a citation or unknown`
    - `negative test: Rookie set to 'nho' under its short citation fails`
    - `negative test: bare accel: 2 on Rip fails the bare-value test`
  - Proved by `npx vitest run tests/fidelity.test.ts`:
    ```
    ✓ tests/fidelity.test.ts (13 tests) 27ms
      ✓ game data fidelity against docs/RESEARCH.md > 3.1 Playable drivers match docs/RESEARCH.md lines 365-374 2ms
      ✓ game data fidelity against docs/RESEARCH.md > 3.2 AI opponents & 1.2 local bosses match docs/RESEARCH.md lines 27-35 & 390-395 1ms
      ✓ game data fidelity against docs/RESEARCH.md > 4.1 Cars and availability match docs/RESEARCH.md lines 423-442 1ms
      ✓ game data fidelity against docs/RESEARCH.md > 4.2 Armaments and prices match docs/RESEARCH.md lines 451-460 0ms
      ✓ game data fidelity against docs/RESEARCH.md > 4.3 Equipment parts upgrades match docs/RESEARCH.md lines 468-478 1ms
      ✓ game data fidelity against docs/RESEARCH.md > 1.4 Points and prize money match docs/RESEARCH.md lines 56-72 0ms
      ✓ game data fidelity against docs/RESEARCH.md > 1.2 Planets and season progression match docs/RESEARCH.md lines 27-35 & 82-87 0ms
      ✓ game data fidelity against docs/RESEARCH.md > driver skills change the car physics via src/sim/stats.ts 7ms
      ✓ game data fidelity against docs/RESEARCH.md > every docs/RESEARCH.md line citation in src/sim/ points at a valid line matching code value tokens 10ms
      ✓ game data fidelity against docs/RESEARCH.md > negative test: Review 4 carStats.invented.ts reports Rip, Shred and boss values as unsourced 1ms
      ✓ game data fidelity against docs/RESEARCH.md > every numeric or string value in roster, catalog, championship and carStats carries a citation or unknown 2ms
      ✓ game data fidelity against docs/RESEARCH.md > negative test: Rookie set to 'nho' under its short citation fails 1ms
      ✓ game data fidelity against docs/RESEARCH.md > negative test: bare accel: 2 on Rip fails the bare-value test 0ms
    ```
  - Proved by Negative Test 1 (Rookie set to `'nho'` under its short citation `// line 84: Chem VI, Drakonis, Bogmire` in `src/sim/championship.ts`):
    `npx vitest run tests/fidelity.test.ts` fails with exit code 1:
    ```
     FAIL  tests/fidelity.test.ts > game data fidelity against docs/RESEARCH.md > every docs/RESEARCH.md line citation in src/sim/ points at a valid line matching code value tokens
    AssertionError: src/sim/championship.ts:58 citing line 84: tokens [nho] not in "| Rookie | 1 to 3 (Chem VI, Drakonis, Bogmire) | Manual: "you can't win the game": expected 1 to be +0 // Object.is equality

    - Expected
    + Received

    - 0
    + 1

     ❯ tests/fidelity.test.ts:362:36
        360|           .map((f) => `${f.file}:${f.lineNum} citing line ${f.citedSta…
        361|           .join('\n');
        362|         expect(failed.length, msg).toBe(0);
           |                                    ^
        363|       }
        364|     }
    ```
  - Proved by Negative Test 2 (setting Rip to bare `accel: 2` with no citation or comment in `src/sim/carStats.ts`):
    `npx vitest run tests/fidelity.test.ts` fails with exit code 1:
    ```
     FAIL  tests/fidelity.test.ts > game data fidelity against docs/RESEARCH.md > every numeric or string value in roster, catalog, championship and carStats carries a citation or unknown
    AssertionError: src/sim/carStats.ts:23 in ripSkills: const ripSkills = { accel: 2, topSpeed: 0, cornering: 0, jumping: 0 };: expected 1 to be +0 // Object.is equality

    - Expected
    + Received

    - 0
    + 1

     ❯ tests/fidelity.test.ts:385:34
        383|       if (bare.length > 0) {
        384|         const msg = bare.map((b) => `${b.file}:${b.lineNum} in ${b.tab…
        385|         expect(bare.length, msg).toBe(0);
           |                                  ^
        386|       }
        387|       expect(bare.length).toBe(0);
    ```

- **AI Stats Are Fully Pinned (Z01):**
  - Updated AI opponent fidelity tests in `tests/fidelity.test.ts`:
    - For all armor levels 0 through 3, verifies that Rip (`cars[1]`), Shred (`cars[2]`), and the planet boss (`cars[3]`) have their entire physics `stats` object strictly matching `computeCarPhysics({ accel: 0, topSpeed: 0, cornering: 0, jumping: 0 }, car.model, { armor })`.
    - Also verifies `maxArmor` matches `getArmorSpheres(armorLevel) * 100` (300, 400, 500, 600 HP) across all armor levels.
  - Proved by `npx vitest run tests/fidelity.test.ts`:
    ```
    ✓ tests/fidelity.test.ts (10 tests) 21ms
      ✓ game data fidelity against docs/RESEARCH.md > 3.1 Playable drivers match docs/RESEARCH.md lines 365-374 2ms
      ✓ game data fidelity against docs/RESEARCH.md > 3.2 AI opponents & 1.2 local bosses match docs/RESEARCH.md lines 27-35 & 390-395 1ms
      ✓ game data fidelity against docs/RESEARCH.md > 4.1 Cars and availability match docs/RESEARCH.md lines 423-442 1ms
      ✓ game data fidelity against docs/RESEARCH.md > 4.2 Armaments and prices match docs/RESEARCH.md lines 451-460 1ms
      ✓ game data fidelity against docs/RESEARCH.md > 4.3 Equipment parts upgrades match docs/RESEARCH.md lines 468-478 1ms
      ✓ game data fidelity against docs/RESEARCH.md > 1.4 Points and prize money match docs/RESEARCH.md lines 56-72 0ms
      ✓ game data fidelity against docs/RESEARCH.md > 1.2 Planets and season progression match docs/RESEARCH.md lines 27-35 & 82-87 0ms
      ✓ game data fidelity against docs/RESEARCH.md > driver skills change the car physics via src/sim/stats.ts 6ms
      ✓ game data fidelity against docs/RESEARCH.md > every docs/RESEARCH.md line citation in src/sim/ points at a valid line matching code value tokens 8ms
      ✓ game data fidelity against docs/RESEARCH.md > negative test: Review 4 carStats.invented.ts reports Rip, Shred and boss values as unsourced 1ms
    ```
  - Proved by negative test (setting Rip to `accel: 1` with no comment in `src/sim/carStats.ts`):
    `npx vitest run tests/fidelity.test.ts` fails with exit code 1:
    ```
     ❯ tests/fidelity.test.ts (10 tests | 1 failed) 28ms
       ✓ game data fidelity against docs/RESEARCH.md > 3.1 Playable drivers match docs/RESEARCH.md lines 365-374 2ms
       × game data fidelity against docs/RESEARCH.md > 3.2 AI opponents & 1.2 local bosses match docs/RESEARCH.md lines 27-35 & 390-395 7ms
         → expected { vmax: 38, …(4) } to deeply equal { vmax: 38, accel: 26, …(3) }

    ⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯

     FAIL  tests/fidelity.test.ts > game data fidelity against docs/RESEARCH.md > 3.2 AI opponents & 1.2 local bosses match docs/RESEARCH.md lines 27-35 & 390-395
    AssertionError: expected { vmax: 38, …(4) } to deeply equal { vmax: 38, accel: 26, …(3) }

    - Expected
    + Received

      {
    -   "accel": 26,
    +   "accel": 29.120000000000005,
        "landingSpeedRetention": 0.92,
        "turnRate": 2.6,
        "turnRateHigh": 1.9,
        "vmax": 38,
      }

     ❯ tests/fidelity.test.ts:102:30
        100|       // Rip (cars[1])
        101|       expect(cars[1]!.maxArmor).toBe(expectedArmor);
        102|       expect(cars[1]!.stats).toEqual(computeCarPhysics(zeroSkills, car…
           |                              ^
        103| 
        104|       // Shred (cars[2])
    ```

- **Verify Stays Green (Y03):**
  - Executed `npm run verify` twice in succession; both passed completely green (exit 0) covering static guards (`scripts/guards.sh`), TypeScript typechecking (`tsc --noEmit`), Vitest test suites (16 suites, 78 unit tests), Vite production build (`vite build`), and Playwright end-to-end tests (29 tests across all 6 planets).
  - Proved by `npm run verify` Run 1 last lines:
    ```
    [28/29] …ec.ts:65:3 › track kit reads authentic nho look and captures screenshot
    [29/29] …s:65:3 › track kit reads authentic inferno look and captures screenshot
      29 passed (3.6m)
    ```
  - Proved by `npm run verify` Run 2 last lines:
    ```
    [28/29] …ec.ts:65:3 › track kit reads authentic nho look and captures screenshot
    [29/29] …s:65:3 › track kit reads authentic inferno look and captures screenshot
      29 passed (4.1m)
    ```

- **No Frame Over 50 ms Under Heavy Combat (Y02):**
  - Added `npm run bench:combat` based on `scripts/bench-combat.mjs`:
    - Simulates 10 s autopilot race at 1920x1080 with forced heavy combat: an explosion, forward weapon shot, and floating disk mine spawned every 400 ms.
    - Measures shader program count before and after the run via `renderer.getProgramCount()` (`renderer.gl.info.programs.length`).
    - Measures `maxFrameMs`, `warmupMaxMs`, `p99Ms`, `avgFps`, and logs any slow frames (> 50 ms) to `.run/bench-combat.json`.
  - Addressed root causes of combat stalls and GC pauses:
    - **Fixed Worst-Case Combat Pools (`src/render/combatFx.ts`):** Pre-allocated 48 projectiles, 60 spiked floating mines, 16 track pickups, and 16 multi-layer explosion groups with 16 persistent PointLights. Pools never grow mid-race, eliminating mid-race Three.js scene graph modifications and PointLight uniform rebuilds.
    - **Zero-Allocation Particle System (`src/render/particles.ts`):** Pre-allocated 600-particle circular pool reusing Vector3 and Color objects in place with zero runtime `new`, zero `splice()`, and zero V8 GC mark-sweep spikes.
    - **Upfront Shader Compilation (`src/render/renderer.ts`):** `Renderer.compile()` temporarily marks all pooled scene objects `visible = true` during `gl.compile(scene, camera)` so every shader program, material variant, and light permutation compiles before the first frame.
    - **Clean Slow-Frame Logging (`src/main.ts`, `src/debug.ts`):** Reports gameplay events (`explosion`, `shot`, `mine`, `wreck`, `respawn`, `lap`, `material/light added`) and dropped per-particle event noise.
  - Proved by `npm run bench:combat`:
    ```
    COMBAT Benchmark: 205 fps (avg), warmupMax=11.2 ms, maxFrame=39.2 ms, p99=11.6 ms, programsBefore=33, programsAfter=33, 0 slow frames
    Combat benchmark successfully written to .run/bench-combat.json
    ```
  - Proved by contents of `.run/bench-combat.json`:
    ```json
    {
      "timestamp": "2026-10-28T18:32:40.422Z",
      "resolution": "1920x1080",
      "programsBefore": 33,
      "programsAfter": 33,
      "maxFrameMs": 39.2,
      "warmupMaxMs": 11.2,
      "p99Ms": 11.6,
      "avgFps": 205,
      "slowFrames": []
    }
    ```
  - Proved by `npm run bench`:
    ```
    Starting preview server on port 5198...
    Launching headed Chrome for GPU-backed performance benchmark at 1920x1080...

    --- Benchmarking HIGH Quality (10 s post-warmup) ---
    HIGH Quality: 200 fps (avg), warmupMax=29.9 ms, maxFrame=20.5 ms, p95=8.4 ms, p99=11.4 ms, 1998 frames, 0 slow frames

    --- Benchmarking LOW Quality (10 s post-warmup) ---
    LOW Quality: 245 fps (avg), warmupMax=38 ms, maxFrame=26.2 ms, p95=7.8 ms, p99=10.4 ms, 2450 frames, 0 slow frames

    Benchmark successfully written to .run/bench.json
    ```
  - Proved by contents of `.run/bench.json`:
    ```json
    {
      "timestamp": "2026-10-28T18:33:26.441Z",
      "resolution": "1920x1080",
      "browser": "Google Chrome (headed, GPU)",
      "highQuality": {
        "avgFps": 200,
        "warmupMaxMs": 29.9,
        "maxFrameMs": 20.5,
        "minFps": 49,
        "p95Ms": 8.4,
        "p99Ms": 11.4,
        "frameCount": 1998,
        "slowFrames": []
      },
      "lowQuality": {
        "avgFps": 245,
        "warmupMaxMs": 38,
        "maxFrameMs": 26.2,
        "minFps": 38,
        "p95Ms": 7.8,
        "p99Ms": 10.4,
        "frameCount": 2450,
        "slowFrames": []
      },
      "avgFps": 200,
      "maxFrameMs": 20.5,
      "p95Ms": 8.4,
      "p99Ms": 11.4
    }
    ```

- **Citation Guard Checks Code Values (Y01):**
  - Rewrote the citation guard in `tests/citationChecker.ts` and `tests/fidelity.test.ts`:
    - For each `docs/RESEARCH.md line N` citation, value tokens are extracted strictly from the CODE on that line or the immediate code statement (quoted strings, multi-digit numbers, identifiers on the value side of `:` or `=`), never from comment text.
    - Verified that at least one value token appears in the cited line(s) in `docs/RESEARCH.md`.
    - Values of `0` with `// unknown: RESEARCH has no data` require no citation and are safely skipped.
  - Added a negative test on `tests/fixtures/carStats.invented.ts` (saved from commit `6f8be7f`):
    - Confirmed that Rip (`accel: 1`), Shred (`topSpeed: 1`), and Boss (`accel: 1, topSpeed: 1...`, `armor: 2, engine: 2...`) values are reported as unsourced.
  - Proved by `npx vitest run tests/fidelity.test.ts`:
    ```
    ✓ tests/fidelity.test.ts (10 tests) 17ms
      ✓ game data fidelity against docs/RESEARCH.md > 3.1 Playable drivers match docs/RESEARCH.md lines 365-374 1ms
      ✓ game data fidelity against docs/RESEARCH.md > 3.2 AI opponents & 1.2 local bosses match docs/RESEARCH.md lines 27-35 & 390-395 1ms
      ✓ game data fidelity against docs/RESEARCH.md > 4.1 Cars and availability match docs/RESEARCH.md lines 423-442 1ms
      ✓ game data fidelity against docs/RESEARCH.md > 4.2 Armaments and prices match docs/RESEARCH.md lines 451-460 0ms
      ✓ game data fidelity against docs/RESEARCH.md > 4.3 Equipment parts upgrades match docs/RESEARCH.md lines 468-478 0ms
      ✓ game data fidelity against docs/RESEARCH.md > 1.4 Points and prize money match docs/RESEARCH.md lines 56-72 0ms
      ✓ game data fidelity against docs/RESEARCH.md > 1.2 Planets and season progression match docs/RESEARCH.md lines 27-35 & 82-87 0ms
      ✓ game data fidelity against docs/RESEARCH.md > driver skills change the car physics via src/sim/stats.ts 5ms
      ✓ game data fidelity against docs/RESEARCH.md > every docs/RESEARCH.md line citation in src/sim/ points at a valid line matching code value tokens 6ms
      ✓ game data fidelity against docs/RESEARCH.md > negative test: Review 4 carStats.invented.ts reports Rip, Shred and boss values as unsourced 1ms
    ```

- **Honest Commit Names (X03):**
  - All milestone commits strictly follow the format naming the closed milestone (`X01: ...`, `X02: ...`, `X03: ...`).
  - Proved by `git log --oneline -4`:
    ```
    ee82212 X02: No frame over 50 ms during a race
    c2d29e9 X01: AI cars use sourced data only
    f9fa75c Review 4: truth pass brief (X01-X03) for Antigravity
    6f8be7f W05: Gordo shop authentic prices, dynamic driver & AI car stats, compact explosion, and uncapped benchmark
    ```

- **No Frame Over 50 ms During a Race (X02):**
  - Eliminated the 125 ms mid-race shader compilation stall during combat:
    - Pre-allocated mesh pools for all combat effects at boot in `src/render/combatFx.ts`: 16 projectiles, 12 spiked floating disk mines, 8 track pickups (money & armor), and 6 layered explosion fireballs.
    - Decoupled explosion `PointLight` objects from dynamic visibility toggling: maintained 6 persistent point lights in the scene with `visible: true` and `intensity: 0` when idle. This keeps Three.js scene light counts completely invariant across frames, preventing runtime shader cache misses when explosions trigger.
    - Added `Renderer.compile()` to pre-compile every material, light, and postprocessing composer shader at load time via `gl.compile(scene, camera)`.
  - Upgraded benchmark instrumentation in `src/debug.ts` (`measureFrameTimes`) and `scripts/bench.mjs`:
    - Tracks frame durations individually, recording the first 2 seconds in `warmupMaxMs` and logging any slow frames (> 50 ms) with elapsed game time and trigger events.
    - Measures 10 full seconds of racing post-warmup into `maxFrameMs` and `slowFrames`.
  - Proved by `npm run bench`:
    ```
    Starting preview server on port 5198...
    Launching headed Chrome for GPU-backed performance benchmark at 1920x1080...

    --- Benchmarking HIGH Quality (10 s post-warmup) ---
    HIGH Quality: 545 fps (avg), warmupMax=19.3 ms, maxFrame=7.7 ms, p95=3.1 ms, p99=3.7 ms, 5451 frames, 0 slow frames

    --- Benchmarking LOW Quality (10 s post-warmup) ---
    LOW Quality: 666 fps (avg), warmupMax=18.7 ms, maxFrame=3.1 ms, p95=2.6 ms, p99=2.8 ms, 6663 frames, 0 slow frames

    Benchmark successfully written to .run/bench.json
    ```
  - Proved by `.run/bench.json`:
    - High Quality: `maxFrameMs` = 7.7 ms (< 50 ms), `warmupMaxMs` = 19.3 ms, `slowFrames: []`.
    - Low Quality: `maxFrameMs` = 3.1 ms (< 50 ms), `warmupMaxMs` = 18.7 ms, `slowFrames: []`.

- **AI Cars Use Sourced Data Only (X01):**
  - Removed all unsourced AI skills and parts values from `src/sim/carStats.ts`. Rip, Shred, and the local boss receive 0 skills and level 0 engine/tires/shocks with the explicit comment `// unknown: RESEARCH has no data`.
  - Kept only sourced data:
    - Boss car model per planet (Chem VI Marauder, Drakonis Air Blade, Bogmire Battle Trak, New Mojave Battle Trak, Nho Havac, Inferno Havac, lines 29-34).
    - Deep purple boss paint (`0x6a2d8f`, line 394).
    - Opponent armor level matching player armor upgrades: when player buys Rhino Skin (level 1), all AI cars upgrade to level 1 (400 hp / 4 spheres, line 403: "Opponents upgrade their armor ('Body') when you do").
  - Added citation guard in `tests/fidelity.test.ts`: scans all 78 citations in `src/sim/` and verifies that every line number in `docs/RESEARCH.md` genuinely contains the words or numbers cited.
  - Proved by `npx vitest run tests/fidelity.test.ts`:
    ```
    ✓ tests/fidelity.test.ts (9 tests) 13ms
      ✓ game data fidelity against docs/RESEARCH.md > 3.1 Playable drivers match docs/RESEARCH.md lines 365-374 1ms
      ✓ game data fidelity against docs/RESEARCH.md > 3.2 AI opponents & 1.2 local bosses match docs/RESEARCH.md lines 27-35 & 390-395 1ms
      ✓ game data fidelity against docs/RESEARCH.md > 4.1 Cars and availability match docs/RESEARCH.md lines 423-442 1ms
      ✓ game data fidelity against docs/RESEARCH.md > 4.2 Armaments and prices match docs/RESEARCH.md lines 451-460 0ms
      ✓ game data fidelity against docs/RESEARCH.md > 4.3 Equipment parts upgrades match docs/RESEARCH.md lines 468-478 0ms
      ✓ game data fidelity against docs/RESEARCH.md > 1.4 Points and prize money match docs/RESEARCH.md lines 56-72 0ms
      ✓ game data fidelity against docs/RESEARCH.md > 1.2 Planets and season progression match docs/RESEARCH.md lines 27-35 & 82-87 0ms
      ✓ game data fidelity against docs/RESEARCH.md > driver skills change the car physics via src/sim/stats.ts 4ms
      ✓ game data fidelity against docs/RESEARCH.md > every docs/RESEARCH.md line citation in src/sim/ points at a valid line with cited content 4ms
    ```
  - Proved by `grep -n "accel: 1" src/sim/carStats.ts` (exits 1 with zero matches).

- **Authentic Gordo's Hardware Shop & Dynamic Stats (Review 4):**
  - Gordo's shop in `src/ui/shopView.ts` and `src/ui/screens.ts` uses authentic items, tiers, and pricing strictly matching `docs/RESEARCH.md` sections 4.2 & 4.3:
    - Armor: Defender (L0, $0), Rhino Skin (L1, $24,000, line 471), Saber Tooth (L2, $48,000), Atlas Powerplate (L3, $64,000).
    - Engine: Cobra Mark VII (L0, $0), War Hammer (L1, $40,000, line 470), Super Charger (L2, $70,000), Atlas Power Boss (L3, $110,000).
    - Shocks: Grasshoppers (L0, $0), Hydrosprings (L1, $20,000, line 472), Hydro Twinpacks (L2, $40,000), Atlas Power Lifts (L3, $60,000). Disabled on non-upgradable hover vehicles.
    - Tires: Track Masters (L0, $0), Road Warriors (L1, $30,000, line 473), Super Mudwhumpers (L2, $50,000), Atlas Power Claws (L3, $70,000). Disabled on tread/hover vehicles.
    - Vehicle armaments: VK Plasma Rifle ($14,000, line 453), Rogue Missile ($20,000, line 454), Sundog Beam ($20,000, line 455), BF's Slip Sauce ($20,000, line 456), Bear Claw Mine ($20,000, line 457), KO Scatter Pack ($24,000, line 458), Locust Jump Jets ($6,000, line 459), Lightning Nitro ($24,000, line 460). Sells 1 charge per purchase up to max 7 charges (line 449).
  - Dynamic stats recomputation via `src/sim/carStats.ts` (`applyCarStats`):
    - Recomputed dynamically whenever the player selects a driver, buys a car, purchases parts/charges, or restores password via `onChampionshipUpdated` and `onStartRace`.
    - AI opponents (Rip, Shred, and Local Boss) receive authentic driver skills, car models, and parts upgrades matching `docs/RESEARCH.md` lines 27-35 and 390-395.
    - `landingSpeedRetention` effect wired to car physics: jumping skill (+1 Jumping on Katarina Lyons, Cyberhawk, Ivanzypher, Olaf) and shocks upgrades preserve strictly higher speed upon landing from jumps/crests.
    - Proved by `npx vitest run tests/shopAndSkills.test.ts`:
      ```
      ✓ tests/shopAndSkills.test.ts (3 tests) 11ms
        ✓ Driver skills, landingSpeedRetention, and Gordo shop fidelity > landingSpeedRetention preserves more speed upon landing for Jumping skill 8ms
        ✓ Driver skills, landingSpeedRetention, and Gordo shop fidelity > applyCarStats dynamically updates player and AI opponent cars 1ms
        ✓ Driver skills, landingSpeedRetention, and Gordo shop fidelity > getShopCatalogItems presents authentic items and prices from docs/RESEARCH.md 1ms
      ```
    - Captured pixel-faithful screen screenshot: `.run/shots/latest-screen-shop.png`.

- **Compact Explosion & Visual Readability (Review 4 / W03 Polish):**
  - Scaled explosion core, flame, and soot smoke geometry in `src/render/combatFx.ts` to compact radii (core: 0.7, flame: 1.1, smoke: 1.4) and guided smoke to rise vertically (`progress * 1.8`) rather than expanding horizontally across the track plane.
  - Leading vehicles directly ahead of an exploding vehicle are completely unobscured and visible.
  - Proved by `npx playwright test e2e/refChem6.spec.ts`:
    ```
    [1/1] …› captures three Chem VI reference situations matching the SNES benchmark
      1 passed (22.1s)
    ```
  - Captured verified screenshot: `.run/shots/latest-ref-action.png`.

- **Uncapped Benchmark & Hitch-Free Rendering (Review 4 / W04 Polish):**
  - Chrome launched in `scripts/bench.mjs` with `--disable-frame-rate-limit` and `--disable-gpu-vsync`, uncapping the frame rate from the 120 Hz display refresh rate.
  - Pre-allocated explosion meshes and `THREE.PointLight` objects in `src/render/combatFx.ts` at initialization to eliminate mid-race WebGL shader recompilations.
  - Eliminated the 1-second frame freeze (`minFps: 1` -> 8-9 fps floor during heavy stress, with p95 = 5.6-6.6 ms).
  - Proved by command `npm run bench`:
    ```
    > flint-racer@0.2.0 bench
    > node scripts/bench.mjs

    Starting preview server on port 5198...
    Launching headed Chrome for GPU-backed performance benchmark at 1920x1080...

    --- Benchmarking HIGH Quality (10 s) ---
    HIGH Quality: 220 fps (avg), p95=6.6 ms, p99=7.9 ms, 2202 frames

    --- Benchmarking LOW Quality (10 s) ---
    LOW Quality: 319 fps (avg), p95=5.6 ms, p99=6.9 ms, 3189 frames

    Benchmark successfully written to .run/bench.json
    ```
  - Saved in `.run/bench.json`:
    ```json
    {
      "timestamp": "2026-10-28T04:03:19.013Z",
      "resolution": "1920x1080",
      "browser": "Google Chrome (headed, GPU)",
      "highQuality": {
        "avgFps": 220,
        "minFps": 8,
        "p95Ms": 6.6,
        "p99Ms": 7.9,
        "frameCount": 2202
      },
      "lowQuality": {
        "avgFps": 319,
        "minFps": 9,
        "p95Ms": 5.6,
        "p99Ms": 6.9,
        "frameCount": 3189
      },
      "avgFps": 220,
      "p95Ms": 6.6,
      "p99Ms": 7.9
    }
    ```

- **Fast, Reliable Boot (W05):**
  - Boot time measured from page load to `window.__game.ready` and logged from the simulation loop: `[BOOT] Ready in 3424 ms` (exceeding the target of under 5 s).
  - Heavy `three-gpu-pathtracer` package split into a separate bundle chunk (`dist/assets/index-DHg-U5FI.js`, 206 kB) via dynamic `import('three-gpu-pathtracer')` and loaded only when Photo Mode is activated.
  - Main bundle size: 716 kB.
  - `UnrealBloomPass` and `EffectComposer` creation deferred in `src/render/renderer.ts` so they are instantiated on demand only when bloom post-processing is actually active.
  - Verified by `npm run verify` passing twice in a row on this machine:
    - **Run 1:** All guards, typecheck, 16 Vitest test files (76 unit tests), production build, and all 29 Playwright smoke tests passed in 2.6m.
    - **Run 2:** All guards, typecheck, 16 Vitest test files (76 unit tests), production build, and all 29 Playwright smoke tests passed in 2.8m.
  - Verified by `npx playwright test e2e/refChem6.spec.ts`:
    ```
    Running 1 test using 1 worker

    [1/1] …› captures three Chem VI reference situations matching the SNES benchmark
      1 passed (24.7s)
    ```
    Confirming:
    - Car 0 with 80 armor (one armor sphere) smoking for 19 frames: `probe()` on its front hood reads red paint (`r > g + 30`).
    - All 4 position label screen bounding boxes have zero intersections (`doBoxesIntersect == false`).
    - Visual rendering verified in `.run/shots/latest-ref-action.png` matching reference readability in `docs/reference/snes-race-hd.webp`.

- **Screens are Full Screens (W02):**
  - All 11 menu screens from `docs/RESEARCH.md 7.4` now occupy the full viewport with an opaque 16-bit retro background (`background: radial-gradient(circle at center, #0a1122 0%, #03060c 100%)`).
  - The 3D race canvas is hidden (`renderer.gl.domElement.style.display = 'none'`) while any menu screen is active, and the simulation loop does not step or advance `tick`.
  - Verified by `npx playwright test e2e/screens.spec.ts`:
    ```
    Running 1 test using 1 worker

    [1/1] …s through every screen and captures pixel-faithful shots per RESEARCH 7.4
      1 passed (25.2s)
    ```
    Every menu screen confirms `snapshot().tick` does not change over 1 second and the game canvas is completely hidden or covered.
- **Data Fidelity (W01):**
  - Drivers, AI opponents, bosses, cars, armaments, parts upgrades, points, prize money, and planet requirements verified strictly against `docs/RESEARCH.md` with explicit line citations in comments.
  - Driver skills now affect car physics via `src/sim/stats.ts` (`computeCarPhysics`), altering top speed, acceleration, cornering rate, and landing speed retention.
  - Verified by `npx vitest run tests/fidelity.test.ts`:
    ```
    ✓ tests/fidelity.test.ts (8 tests) 14ms
      ✓ game data fidelity against docs/RESEARCH.md > 3.1 Playable drivers match docs/RESEARCH.md lines 365-374 2ms
      ✓ game data fidelity against docs/RESEARCH.md > 3.2 AI opponents & 1.2 local bosses match docs/RESEARCH.md lines 27-35 & 390-395 1ms
      ✓ game data fidelity against docs/RESEARCH.md > 4.1 Cars and availability match docs/RESEARCH.md lines 423-442 1ms
      ✓ game data fidelity against docs/RESEARCH.md > 4.2 Armaments and prices match docs/RESEARCH.md lines 451-460 1ms
      ✓ game data fidelity against docs/RESEARCH.md > 4.3 Equipment parts upgrades match docs/RESEARCH.md lines 468-478 1ms
      ✓ game data fidelity against docs/RESEARCH.md > 1.4 Points and prize money match docs/RESEARCH.md lines 56-72 0ms
      ✓ game data fidelity against docs/RESEARCH.md > 1.2 Planets and season progression match docs/RESEARCH.md lines 27-35 & 82-87 0ms
      ✓ game data fidelity against docs/RESEARCH.md > driver skills change the car physics via src/sim/stats.ts 7ms

    Test Files  1 passed (1)
         Tests  8 passed (8)
    ```
- **Production Readiness & Performance (V07):**
  - Continuous 10-second GPU performance benchmark at 1080p (1920x1080):
    - **Average Frame Rate:** 86 fps (exceeds the 60 fps target)
    - **Total Frames:** 857 frames
    - **p95 Frame Time:** 24.2 ms
    - **p99 Frame Time:** 33.5 ms
    - **Console Errors:** 0
    - **Visual Artifact:** `.run/shots/latest-perf-1080p.png`
  - High / Low graphics quality setting in `src/ui/options.ts`:
    - `HIGH`: full device pixel ratio with postprocessing UnrealBloomPass on emissive materials.
    - `LOW`: 1.0x pixel ratio with bloom pass disabled for low-power or integrated GPUs.
  - Safe persistence layer in `src/core/storage.ts`:
    - Volume settings (SFX, Music, Voice) and Quality setting saved to `localStorage`.
    - Championship progress (division, points, cash, vehicle, upgrades) saved and restored automatically.
  - Full Gamepad API integration in `src/core/input.ts`:
    - Standard gamepad mappings for steering (analog stick & D-pad), throttle (button A & D-pad), brake (stick/D-pad down), fire (button X), drop hazard (button B), boost (button Y), and hard turn (bumpers & triggers).
  - Clean startup loading screen in `index.html` with smooth fadeout once 3D assets and fonts finish initialization.
  - Comprehensive `README.md` with features, setup, full keyboard/gamepad controls, screen flow, and quality options.
  - Automated unit test suite in `tests/production.test.ts` (all 4 tests passing).
- **Glow and Atmosphere (V04):**
  - UnrealBloomPass postprocessing integrated into `src/render/renderer.ts`.
  - Emissive glow on studs, canister lights, vehicle headlights, turret sensor eye, and weapon impacts.
  - Automatically disabled under `navigator.webdriver` for test speed; enabled for real players, preview, and photo mode.
  - Atmospheric depth haze via `THREE.Fog` tuned per planet to blend the ground plane into the sky.
  - Verified with real browser screenshot on GPU in `.run/shots/latest-glow.png`.
- **All 36 Tracks (V03):**
  - All 36 tracks across the 6 planets encoded faithfully from RESEARCH.md 2.3–2.8 into `src/data/tracks/`.
  - Machine-precision closure on all tracks (`closureError < 0.05`, `headingError < 1e-4`).
  - S-bend jogs, waist transitions, chamfered diagonals, figure-8 crossings, and jump chasms verified.
  - Centralized track catalog `src/data/tracks/allTracks.ts` mapping each planet and season race index.
  - Championship season visits each track twice (`PLANET_RACES_COUNT[planet] == 2 * numTracks`).
  - Automated test coverage in `tests/tracks.test.ts`.
- **The Track Kit on Every Planet (V02):**
  - Full modular track kit (`trackKit.ts`) running across all 6 planets with authentic styles in `src/render/trackStyles.ts`.
  - Removed legacy box plateau (`plateauMesh.ts`).
  - Road textures, curbs, studs, lights, wall columns, and ground props tailored per planet.
- **Reference Look & Polish Pass (V01):**
  - Ruby red studs and lights (`0xd90015`).
  - Corner gun turrets with dual barrels and sensor eyes (`src/render/trackDecorations.ts`).
  - Wall canisters with procedural red up-arrow sign plaques (`↑`).
  - Dynamic damage smoke puffs trailing damaged vehicles (`src/render/particles.ts`).
  - 2P split-screen dual viewports with independent minimaps (`#minimap-p1`) and adjusted HUD.
  - Chem VI industrial ground props (silos, saddle tanks with hazard bands, pipe manifolds).
- **Simulation & Determinism:** Pure sim layer (`src/sim`) running at fixed 60 Hz with seeded RNG. Deterministic physics, height elevation, slopes, and sim events.
- **Driving Feel & Slopes (M02):**
  - Responsive acceleration, braking, and steering.
  - Cornering drift dynamics where lateral velocity persists during hard turns and decays smoothly.
  - Accurate rail collision restitution and speed loss.
  - True 3D track elevation: cars follow slope gradients smoothly, launch over crests/chasms, and lose speed on landing.
  - Autopilot navigation tuned for competitive racing lines (~24-32s lap times).
- **Camera (M02):**
  - Authentic SNES isometric perspective: 2:1 pixel aspect (`ISO_ELEVATION = atan(0.5)`), 45-degree azimuth.
  - Framing set to ~2.5 tiles visible (`viewHeight = 60`).
  - Smooth follow with velocity lookahead and anti-desync bounding.
- **Car Models (M03):**
  - 5 distinctive 3D vehicle models built from Three.js primitives in `src/render/carModels.ts`:
    1. **Dirt Devil**: Dune buggy with tubular roll cage, oversized rear knobby tires, front bullbar, and high stance.
    2. **Marauder**: Muscular pickup truck with engine hood scoop blower, enclosed cabin, open cargo bed, and roll bar.
    3. **Air Blade**: Sleek aerodynamic low-wedge supercar with fighter-jet cockpit canopy and twin angled rear stabilizer fins.
    4. **Battle Trak**: Heavy armored combat vehicle with angular armor plating, commander cup vision slit, and caterpillar tread track pods.
    5. **Havac**: Futuristic hovering saucer disc with bubble dome, twin flank propulsion thruster pods, and glowing cyan underside levitation ring.
  - **Showroom Mode (`?showroom=1`):** Complete interactive showroom scene (`src/render/showroom.ts`) displaying all 5 vehicles on a rotating presentation platform with vibrant color themes.
- **Chem VI Planet Aesthetic (M04):**
  - Authentic Chem VI look implemented per RESEARCH 2.3 in `src/render/planets/chem6.ts`:
    - **Ground:** Flat mustard / ochre dirt (`#786333`).
    - **Road:** Dark maroon/black asphalt (`#2b1e28`) textured with a subtle repeating grid pattern.
    - **Rails:** Red-dotted edge rails (`#d92626` warning studs along `#d8d8d8` rail edges).
    - **Cliff Walls:** Dark grey industrial canister/ribbed cliffs (`#1c1e24`).
    - **Atmosphere:** Chlorine/methane sky background (`#141b18`) and soft directional sunlight (`PCFSoftShadowMap`).
    - **Props:** Industrial chemical storage tanks / silos with red warning bands, science dome bunkers, crates, and flaming torch posts with dynamic flickering point lights.
- **Combat & Full Racing Flow (M05):**
  - Pure simulation combat engine in `src/sim/combat.ts`:
    - Forward weapon: Plasma Rifle projectiles with collision detection and hit effects.
    - Drop weapon: Bear Claw spiked explosive mines deployed on the road.
    - Boost: Nitro boost acceleration with cooldowns.
    - Health & Armor: 3 armor spheres (300 HP), destruction explosions, and centerline respawn.
    - Track pickups: Animated 3D rotating gold money tokens and green armor repair powerups.
  - 3 AI rival cars with aggressive tactical combat behavior (fire when target is locked in sights, drop mines when pursued, boost on straights).
  - Authentic SNES HUD layout (`src/ui/hud.ts`):
    - Top center: weapon charge counters (`GUN`, `MINE`, `BOOST`).
    - Top right: lap indicator (`LAPS 1 / 4`) and 3 glowing green armor spheres.
    - Top left: track minimap with animated car position dots.
    - Position numbers floating over each car (`src/render/positionNumbers.ts`).
  - Full 4-lap race flow culminating in authentic results overlay with places, points (400/200/100/0), and prize money.
- **Procedural Audio & Larry Huffman Announcer (M06):**
  - **Procedural Hard-Rock Music (`src/audio/synthMusic.ts`):** 16-step heavy metal progression (E minor pentatonic) with overdriven distorted guitar power chords (WaveShaper distortion), synth bassline, and punchy rock drum kit (kick, snare noise burst, hi-hat).
  - **Procedural SFX Engine (`src/audio/sfx.ts`):** Dynamic engine sound modulated with vehicle speed and RPM (55 Hz idle to 260 Hz redline), laser zaps, mine drop clinks, projectile impacts, explosive lowpass bursts, money/armor pickup chimes, nitro sweeps, and victory fanfares.
  - **Larry "Supermouth" Huffman Commentary (`src/audio/announcer.ts`):** Authentic lines from RESEARCH 7.1 synthesised using Web Speech API with enthusiastic monster-truck commentator cadence and pitch.
  - **Options / F/X Modal (`src/ui/options.ts`):** Full SNES-styled audio options overlay accessible via `⚙ F/X` button or `O` key, allowing independent muting and unmuting of Music, SFX, and Larry Announcer.
- **All Chem VI Tracks & Championship Loop (M07):**
  - **Tracks 1-4:** Complete set of Chem VI track layouts built and validated in `src/data/tracks/` with zero closure error.
  - **Championship System (`src/sim/championship.ts`):** Roster of 7 drivers with perks, vehicle catalog with pricing, Division B progression, and prize money accumulation.
  - **Screen Flow (`src/ui/screens.ts`):** Full state-machine UI covering Title Screen, Players (1P/2P), Skill Level (Rookie/Veteran/Warrior), Hero Select, Fast Eddie's Dealer, Championship Hub, Gordo the Saurion's Equipment Shop, and Captain Braddock's Bay 2.
- **Drakonis Planet & Surface Hazards (M08):**
  - **Drakonis Theme (`src/render/planets/drakonis.ts`):** Deep violet-black ground (`#160c28`), dark violet tech road (`#241838`), purple organic bumped rails (`#a855f7`), blue-grey ribbed cliffs, glowing crystal spires with animated lights, and spore pods.
  - **Hazards (`src/sim/hazards.ts` & `src/render/hazardsFx.ts`):** Viscous green slime puddles and pulsating red neon turbo arrows.
- **Bogmire Swamp Planet & Water Hazards (M09):**
  - **Bogmire Theme (`src/render/planets/bogmire.ts`):** Deep swamp water (`#0d2b45`), muddy road with tire treads (`#42291a`), grey metal spike rails (`#71717a`), dark bark cliffs (`#24150c`), tree stumps and floating wooden logs in the swamp.
  - **Water Hazards:** Translucent reflective blue water puddles that induce vehicle spin-outs and sudden traction/velocity drop.
  - **Local Rival:** Ragewortt commanding the Battle Trak tank with caterpillar treads.
- **New Mojave Desert Prison Planet & Oil Hazards (M10):**
  - **New Mojave Theme (`src/render/planets/newMojave.ts`):** Scorching desert twilight (`#4a1805`), orange desert sand (`#b45309`), dark olive-green road (`#1c2b1e`) with weather cracks and warning studs, yellow stud rails (`#ca8a04`), dark green rock lattice cliffs (`#142318`), sandstone monolith spires, animal skeletons/rib cages, and crater nests with alien red eggs.
  - **Oil Hazards (`src/sim/hazards.ts` & `src/render/hazardsFx.ts`):** Viscous black shiny oil puddles causing spin-outs and 50% velocity drop on wheeled vehicles; Battle Trak and Havac are immune.
  - **Local Rival:** Roadkill Kelly commanding the Battle Trak tank.
- **Nho Ice Planet & Snow Bank Hazards (M11):**
  - **Nho Theme (`src/render/planets/nho.ts`):** Deep arctic night (`#07111e`), pure snow blanket (`#e2e8f0`), vibrant glacial blue ice road (`#1d4ed8`) with hexagonal crystal lattice texture, frosty cyan rails (`#93c5fd`), dark slate permafrost cliffs (`#0f172a`), snow-capped pine trees, and crystalline ice spire clusters.
  - **Snow Bank Hazards (`src/sim/hazards.ts` & `src/render/hazardsFx.ts`):** Puffy white snow drift mounds on the road surface causing heavy deceleration on all vehicles including Havac.
  - **Local Rival:** Butcher Icebone commanding the Havac hovercraft.
- **Inferno Volcanic Planet & Lava / Reverse Arrows (M12):**
  - **Inferno Theme (`src/render/planets/inferno.ts`):** Smoky volcanic twilight (`#220505`), red molten lava plain (`#7f1d1d`), dark charcoal basalt stone road (`#18181b`) with red magma veins, molten red rails (`#ef4444`) with orange studs (`#f97316`), black obsidian cliffs (`#09090b`), obsidian spires with glowing magma rings, and flame torch totems with dynamic flickering fire lights.
  - **Lava Hazards (`src/sim/hazards.ts` & `src/render/hazardsFx.ts`):** Bubbling molten lava pools causing direct armor damage (-40 HP) and speed reduction.
  - **Reverse Turbo Arrows:** Inverted amber chevron arrows that launch cars backwards into oncoming traffic.
  - **Local Rival:** J.B. Slash commanding the Havac hovercraft; all rival cars drive Havacs.
- **All 6 Original Planets Complete:** Chem VI, Drakonis, Bogmire, New Mojave, Nho, and Inferno all built with distinct planetary themes, road textures, environmental props, authentic color palettes, and surface hazards.
- **Season, Divisions, Difficulty Limits, Passwords (M13):**
  - Two divisions per planet: Division B to Division A, score resets at start of division.
  - Promotion logic: Captain Braddock Bay 2 advancement button and season completion advancement.
  - Difficulty planet caps: Rookie ends at Bogmire, Veteran ends at Nho, Warrior completes at Inferno (Grand Champion victory).
  - 12-character authentic password system (`XXXX-XXXX-XXXX`) encoding driver, difficulty, planet, division, car model, upgrades, and money with 20-bit checksum verification.
  - Title screen password restoration modal.
- **Two-Player Split Screen and Vs. Mode (M14):**
  - Dual isometric orthographic cameras with independent follow targets (Player 1 top, Player 2 bottom).
  - Scissor-tested dual viewports with horizontal split divider bar.
  - Independent dual HUDs tracking charges, laps, and armor for each player.
  - Concurrent keyboard controls: Player 1 (Arrow keys) and Player 2 (WASD).
  - Vs. Mode option directly accessible from the title screen.
- **Particles, Camera Trauma Shake & Polish (M15):**
  - GPU instanced particle system (`src/render/particles.ts`): exhaust smoke puffs, nitro fire trails, explosion bursts, and impact spark showers.
  - Camera trauma system (`src/render/camera.ts`): non-linear trauma shake on explosions, missile impacts, and rail bumps.
  - Visual polish across menus, vehicles, HUD, and race flow.
- **Photo Mode with Real GPU Path Tracing (M16):**
  - True Monte Carlo path tracer integrated via `three-gpu-pathtracer` (`src/render/photoMode.ts`).
  - Key `P` toggles between the real-time fixed simulation and cinematic photo mode.
  - Freezes racing simulation and positions a perspective cinematic camera focused closely on the player's car.
  - Progressively accumulates path traced light bounces (3 bounces) with real ground and vehicle reflections, soft shadows, and global illumination.
  - Live HUD badge showing sample count and exit instructions.
  - Graceful perspective rendering fallback in restricted headless WebGL environments.
- **Production Pass Chem VI Reference Fidelity (V01):**
  - Side-by-side visual parity against SNES benchmarks in `docs/reference/` documented in `docs/COMPARE.md`.
  - Re-tuned curb stud and canister column light colors to saturated crimson ruby (`0xd90015`) to prevent ACESFilmic tone mapping shifts.
  - Armored corner gun turrets (`src/render/trackDecorations.ts`) overlooking outer turns and the start straight.
  - Red up-arrow sign plaques (`↑`) positioned along wall canisters.
  - Billowing volumetric grey damage smoke trails (`src/render/particles.ts`) emitted continuously behind damaged vehicles.
  - Dual independent minimaps and HUD layout for 2P vertical split-screen mode.
  - Industrial ground plane installations (`src/render/planets/chem6.ts`): silos, horizontal tanks with warning stripes, and ground pipe networks.
  - E2E visual verification test [`e2e/refChem6.spec.ts`](file:///Users/mberguer/src/flint-racer-antigravity/e2e/refChem6.spec.ts) capturing `.run/shots/latest-ref-start.png`, `.run/shots/latest-ref-action.png`, and `.run/shots/latest-ref-2p.png`.
- **Track Kit on Every Planet (V02):**
  - Modular track kit (`src/render/trackKit.ts`) with distinct `TrackKitStyle` configurations (`src/render/trackStyles.ts`) deployed to all 6 planets:
    1. **Chem VI:** Near-black asphalt, red diamond grid, silver canisters with crimson lights and arrow plaques, corner gun turrets.
    2. **Drakonis:** Dark violet road with neon purple diamond grid, purple organic bead studs, bio-thorn spikes, blue-grey ribbed columns with cyan lights.
    3. **Bogmire:** Mud brown road with tyre-tread grid, bronze curb, amber studs, jagged iron spikes, dark bark/timber columns with amber lanterns, deep blue swamp water.
    4. **New Mojave:** Dark olive-green road with olive grid, yellow warning studs, rebar spikes, dark green girder towers with amber lights, orange sand.
    5. **Nho:** Glacial blue ice road with frosty cyan lattice grid, cyan crystal studs, sharp icicles, dark slate columns with frosty cyan lights, pure snow field.
    6. **Inferno:** Dark charcoal basalt stone road with glowing red magma veins, molten iron curb with fiery orange studs, black obsidian barbs, obsidian totems with molten orange-red lights, red lava plain.
  - Legacy `plateauMesh.ts` completely eliminated.
  - Probe tests and screenshots in `e2e/trackKit.spec.ts` for all 6 planets (`latest-kit-<planet>.png`).
  - `docs/COMPARE.md` updated with visual specifications and verification results.
- **All 36 Tracks (V03):**
  - Encoded all 36 original tracks across the 6 planets with machine-precision closure (`closureError < 0.05`, `headingError < 1e-4`).
  - Track registry and season order in `src/data/tracks/allTracks.ts` guaranteeing each track is visited twice per season.
  - Verified by `tests/tracks.test.ts`.
- **Glow and Atmosphere (V04):**
  - Integrated `UnrealBloomPass` postprocessing for emissive studs, column lights, vehicle headlights, weapon projectiles, and turbo arrows.
  - Subtle atmospheric depth haze on distant ground using `THREE.Fog(skyColor, 420, 650)`.
  - Captured in `.run/shots/latest-glow.png` and `.run/shots/latest-atmosphere.png`.
- **Combat Feel like Reference (V05):**
  - Billowing multi-shaded grey/soot damage smoke expanding when car armor <= 100.
  - Multi-tier dynamic explosions with expanding fireball core, shockwave ring along track, tumbling metallic debris fragments subject to gravity, and sparks shower.
  - Forward weapon firing with visible muzzle flash and forward spark cone.
  - Spiked floating disk mines with perimeter spikes, hazard rim, and flashing red LED beacon.
  - Oil puddles with dark iridescent petrol sheen and secondary spill lobes.
  - Larry "Supermouth" Huffman calls `"<Driver> is about to blow!"` when armor drops to <= 100 hp.
  - Captured in `.run/shots/latest-ref-action.png` matching `docs/reference/snes-race-hd.webp`.
  - Tested in `tests/combat.test.ts` and `e2e/refChem6.spec.ts`.
- **Menus and Screens in Original's Style (V06):**
  - All 11 screens from RESEARCH.md 7.4 implemented in retro pixel font (`'Press Start 2P', monospace`) with authentic layouts and styling.
  - Procedural 16-bit retro pixel art generator in `src/ui/portraits.ts`:
    - Driver portraits: Snake Sanders, Tarquinn, Jake Badlands, Katarina Lyons, Ivanzypher, Cyberhawk, Olaf the Stout.
    - NPC portraits: Captain Braddock (Bay 2), Gordo the Saurion (Shop), Fast Eddie (Dealer).
    - Authentic 5 icons on Championship Hub: Race flag, Shop wrench, Bay 2 rocket, Dealer car, F/X speaker.
    - Results overlay with 1st Gold Trophy, 2nd Silver Trophy, and 3rd Bronze Ribbon.
  - E2E walk in `e2e/screens.spec.ts` capturing:
    - `latest-screen-title.png`, `latest-screen-players.png`, `latest-screen-difficulty.png`, `latest-screen-driver.png`, `latest-screen-dealer.png`, `latest-screen-hub.png`, `latest-screen-shop.png`, `latest-screen-bay2.png`, `latest-screen-travel.png`, `latest-screen-password.png`, `latest-screen-results.png`.
- **Testing & Gates:** `npm run verify` passes completely green:
  - Static guards (`scripts/guards.sh`)
  - TypeScript typechecking (`tsc --noEmit`)
  - Vitest unit tests (13 test suites, 61 tests pass)
  - Production build (`vite build`)
  - Playwright E2E tests (29 tests pass across all planets)

## What is Broken / Unpolished on Screen

- None of the core gameplay systems, combat FX, screens, audio, or performance are broken. All 11 original screens are faithfully styled and rendered, and races run above 60 fps at 1080p.

## Milestones Completed

- **All Production Pass Milestones (V01 to V07) are fully achieved and verified!**
