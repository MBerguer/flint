# Backlog

One task per session, top to bottom. Each task lists what must be true when it is done and how to prove it.
Rules for working a task are in AGENTS.md. Design decisions are in docs/DESIGN.md (cited as D-section).

## Phase 1: one car on a real track

- [x] T001 Tuning file and real tile size
  - Create `src/data/tuning.ts` exporting every starting number from D5, D6 and D7 as named constants, grouped by
    section (`DRIVE`, `JUMP`, `COLLIDE`, `RACE`, `WEAPON`), each with a one-line comment.
  - Change `TILE` in `src/sim/track.ts` to 24 (D2). Keep `tests/track.test.ts` passing.
  Verify: `tests/tuning.test.ts` checks a few values exist and are positive numbers; all tests pass.

- [x] T002 Grid to pieces converter
  - Add `TrackSpec` type and `specToPieces(spec): Piece[]` in `src/sim/trackGrid.ts` following D4.2 steps 1, 2, 3
    and 5 (no heights yet). Throw a clear Error on dead ends and on more than 64 steps.
  - Add `buildTrackFromSpec(spec)` that returns `buildTrack({ id, name, width, pieces })`.
  Verify: `tests/trackGrid.test.ts`: a plain 8x8 ring closes and has 28 steps; a 3x3 ring closes; a ring with one
  `.` gap on a straight produces exactly one `gap` piece and closes; a grid with a dead end throws.

- [ ] T003 Chem VI track data
  - Encode Chem VI tracks 1 to 4 from RESEARCH.md 2.3 as TrackSpecs in `src/data/tracks/chem6-1.ts` ..
    `chem6-4.ts`, plus `src/data/tracks/index.ts` exporting `TRACKS` (a record by id). Pick the start tile from the
    RESEARCH notes; race direction clockwise on the minimap unless noted.
  - Track 3 is a figure-8: the crossing tile must be passed straight through twice.
  Verify: `tests/tracks.test.ts` loops over every track in `TRACKS`: it builds, closes (`closureError < 0.05`),
  and visits every `#`/`S` tile.

- [x] T004 Heights and slopes
  - Support `heights` in `specToPieces` (D4.2 step 4) and give `chem6-1` the two slope bands RESEARCH.md mentions
    (one tile up by 1 level on each far straight, back down on the next tile).
  Verify: unit test: the built track's max `z` equals 1 level (0.25 * TILE) and the loop still closes in x, y, z.
    Notes: the two bands are authored as one tile up by one level on each far straight, back down on the next tile.

- [x] T005 Plateau and cliffs mesh
  - In `src/render/plateauMesh.ts` build one box per road tile from ground (z = 0) to plateau top (D4.4), with the
    road ribbon from `trackMesh.ts` on top. Cliff sides get a darker material than the top. Gap tiles get no block.
  - Ground plane at z = 0 covering the 8x8 grid plus a margin of 2 tiles.
  - `main.ts` shows `chem6-1` instead of the test loop.
  Verify: e2e `e2e/track.spec.ts` loads the game, checks `pixelStats()` (mean > 20, std > 10, buckets > 10), and
  saves `.run/shots/latest-track.png`.

- [x] T006 Car physics, flat ground
  - `src/sim/car.ts`: `CarState`, `createCar(spawn)`, `stepCar(car, input, track, dt)` with throttle, brake, drag,
    top speed, steering and grip/slide per D5.2 (base values only, no skills yet). Cars stay at plateau height.
  Verify: `tests/car.test.ts`: from rest, full throttle for 5 s reaches between 90% and 100% of vmax; with no
  throttle it slows down; steering at speed changes heading; at high speed a hard steer produces sideways velocity
  that then decays (slide).

- [x] T007 Rails
  - Cars collide with the road edge rails per D5.4 using `projectOnTrack` lateral offset; speed loss and bounce.
  Verify: unit test: a car driven straight at a rail at 30 u/s ends with |lateral| <= road half width and lower
  speed, and never crosses the rail over 300 steps.

- [x] T008 Player car on screen
  - `src/render/carMesh.ts`: a placeholder car mesh (body + cabin + 4 wheels, 3.2 x 1.8) that follows the sim car
    position and heading every frame. Wheels spin with speed.
  - Keyboard drives player 0 (arrows; `/` fire, `.` drop, right Shift boost, `KeyQ`/`KeyE` hard turn). Add
    `hardTurn` to `InputState`.
  - Camera follows the player per D8 (smoothing + look-ahead).
  - `snapshot()` returns `player: { x, y, z, heading, speed }`.
  Verify: e2e `e2e/drive.spec.ts`: manual mode, hold throttle for 180 steps, assert speed > 20 and that the
  position moved more than 40 units; screenshot `latest-drive.png`.

- [x] T009 Lap counting
  - `src/sim/race.ts`: per-car progress along the centerline, half-lap checkpoint, lap count (D6). Wrong-way
    detection flag when moving backwards along the centerline for more than 1 s.
  Verify: unit test drives a scripted "autopilot" (steer toward a point 2 tiles ahead on the centerline) around
  `chem6-1` and gets lap 1 completed; driving backwards over the line does not count a lap.

- [ ] T010 Jumps and falling
  - Airborne state, gravity, slope crest launch, landing loss (D5.3). Gaps: a car that is not airborne over a gap
    tile falls; falling and respawn per D4.4.
  - Add a `chem6-gaptest` dev track with one gap to test it (not used in the championship).
  Verify: unit tests: crossing the gap at full speed lands on the far side grounded; crossing at 8 u/s falls,
  loses 100 hp and respawns grounded on the centerline within 2 s.

## Phase 2: a full race against three AI cars

- [ ] T011 Four cars and the start grid
  - Race state holds 4 cars. Grid 2 x 2 behind the start line (D6). Car-to-car collisions per D5.4.
  Verify: unit test: all 4 spawn on the road, not overlapping; two cars driven into each other separate and both
  lose speed.

- [ ] T012 AI driving
  - `src/sim/ai.ts`: follow the centerline with look-ahead, a per-driver lane offset, braking before corners based
    on the curvature ahead. Uses the same `InputState` as the player (no cheating physics).
  Verify: unit test: 3 AI cars alone complete 4 laps of every Chem VI track in under 240 s of sim time each and
  never fall off.

- [ ] T013 Race flow
  - Countdown 3 s (inputs ignored), race, finish order, results data (place, points, prize per RESEARCH 1.4).
  - `snapshot()` gains `race: { phase, lap, position, laps, results }`.
  Verify: unit test: a full race where the player uses the autopilot finishes with 4 placed cars and points
  400/200/100/0 in place order.

- [ ] T014 Position numbers and minimap
  - Floating position number above each car; minimap top-left drawing the track grid and coloured car dots (D8).
  Verify: e2e: start a race, step 300, assert the minimap canvas exists and has non-background pixels; screenshot.

- [ ] T015 Results screen
  - DOM overlay after the race: top three with trophy names, points and prize (RESEARCH 1.4), "Continue" button.
  Verify: e2e: run a race to the end in manual mode with the autopilot, assert the results overlay shows 3 rows
  with the right point values.

## Phase 3: weapons, damage, pickups

- [ ] T016 Armor and destruction
  - Armor in hp (D7), destroyed state, explosion event, respawn after 2 s at the same progress.
  Verify: unit test: applying 300 hp to a new car destroys it; it respawns with full armor after 120 steps.

- [ ] T017 Plasma Rifle
  - Forward projectile per D7, uses charges, 1 charge on a new car, refill at each lap. Hits damage the target and
    never the owner. Kill gives the shooter $1,000.
  Verify: unit test: a car directly behind another fires and hits it within 60 steps; charges go 1 -> 0 -> refilled
  after the lap; a kill credits $1,000.

- [ ] T018 Rogue Missile and Sundog Beam
  - Missile: faster, gentle homing, 120 hp. Sundog: slow, strong homing on the nearest rival, can turn backwards.
  Verify: unit tests for homing: a missile fired at a target 20 degrees off the heading still hits; a sundog fired
  with the target behind the shooter turns and hits it.

- [ ] T019 Drop weapons
  - Slip Sauce (spin 0.8 s, Battle Trak and Havac immune), Bear Claw Mine (90 hp), KO Scatter Pack (3 mines, 8 s).
    Own mines hurt the owner.
  Verify: unit tests for each: effect on a car that drives over it; immunity rules; scatter mines expire.

- [ ] T020 Boosts
  - Lightning Nitro (D5.3) and Locust Jump Jets (hop, can clear a mine and a gap when used at the lip).
  Verify: unit tests: nitro raises top speed for 1.2 s then returns; jump jets make the car airborne and it clears
  a mine placed 6 units ahead.

- [ ] T021 Pickups
  - Money (+$1,000) and armor (+1 sphere up to max) pickups from track `features`, respawn after 10 s (D4.3). Add
    two of each to every Chem VI track.
  Verify: unit test: driving over each applies the effect once and the pickup is gone until respawn.

- [ ] T022 AI combat
  - AI fires the forward weapon when a rival is in a narrow cone ahead and in range; drops mines when a rival is
    close behind; uses boost on long straights. Line of sight only (RESEARCH 3.2).
  Verify: unit test: an AI with a rival directly ahead fires within 1 s; with the rival 60 degrees off it does not.

- [ ] T023 Weapon and explosion FX
  - Projectile meshes with emissive glow, muzzle flash, explosion (fireball, debris, point light, camera shake for
    the player), smoke from cars at 1 sphere or less, oil patch and mine meshes.
  Verify: e2e: force a kill through the debug API (add `debug.damage(carIndex, hp)`), step 30, assert
  `pixelStats().mean` rises versus the frame before (explosion light); screenshot `latest-explosion.png`.

## Phase 4: the championship

- [ ] T024 Static game data
  - `src/data/planets.ts`, `cars.ts`, `drivers.ts`, `parts.ts`, `armaments.ts` with every row of RESEARCH.md 1.2,
    3.1, 3.2, 4.1, 4.2 and 4.3 (names, prices, availability, skills, weapons).
  Verify: unit tests check counts (6 planets, 5 cars, 7 drivers, 4 part categories x 4 levels) and a sample of
  prices against RESEARCH.md.

- [ ] T025 Car stats from driver, car and parts
  - `src/sim/stats.ts`: compute the car's physics multipliers from car type, driver skills and part levels (D5.2).
    `stepCar` uses them.
  Verify: unit tests: Air Blade top speed > Marauder; Engine L3 > L0 accel; Cornering driver has more grip;
  Battle Trak ignores oil; Havac ignores surface grip.

- [ ] T026 Season and division logic
  - `src/sim/season.ts`: planet, division (B/A), races run of N, points, money; advance rules, early advance,
    fail-and-replay rules, difficulty planet limits (RESEARCH 1.2 to 1.7). Race order: each track twice per season,
    tracks in order then again.
  Verify: unit tests: 4 wins on Chem VI B reach 1600 and allow advance; ending a season short replays it with
  money kept; Rookie cannot leave Bogmire.

- [ ] T027 Wallet and shop logic
  - Buy parts (next level only), buy ammo charges (max 7), buy a car (loses upgrades and extra charges), repaint.
    Starting money $20,000. No refunds.
  Verify: unit tests for each rule, including "cannot buy with too little money" and "car only on its planets".

- [ ] T028 Screen flow skeleton
  - `src/ui/flow.ts` state machine and plain DOM screens: title, players, difficulty, driver select, dealer, hub
    (5 icons), shop, bay 2, options, race, results, planet travel. Keyboard and mouse navigation.
  Verify: e2e: from title, pick 1 player, Rookie, the first driver, buy a Marauder, reach the hub, start a race,
  and see the race running (snapshot phase is `race`).

- [ ] T029 Driver select screen
  - Portrait (procedural 3D bust or stylised card), name, home planet, two skills; Olaf unlock with Q + E + Tab
    held while scrolling past Tarquinn.
  Verify: e2e: scroll through all 6, then do the unlock and see Olaf.

- [ ] T030 Fast Eddie's dealer
  - Car on a rotating turntable rendered in 3D, stat bars, colour choice, price, buy.
  Verify: e2e: buy the Dirt Devil with the starting money; money drops by $18,000.

- [ ] T031 Gordo's shop
  - Equipment icons, next item and price panel, buy with the rules of T027, joke line on purchase.
  Verify: e2e: buy one armor level and one plasma charge; assert the snapshot values.

- [ ] T032 Hub and Bay 2
  - Hub stats (money, planet, division, races run X of N, score, needed) and Braddock's lines.
  Verify: e2e: hub shows "Races run 0 of 8" on a new game; Bay 2 refuses advance at 0 points.

- [ ] T033 Planet travel
  - Space travel scene between planets (ship flying past the planet globe in its colour from RESEARCH 2).
  Verify: e2e: use `debug.setPoints` to reach the target, advance twice, see the travel scene, land on Drakonis.

## Phase 5: every track

- [ ] T034 Drakonis tracks (RESEARCH 2.4, 5 tracks). Same verify as T003; fix the extraction artifacts noted.
- [ ] T035 Bogmire tracks (RESEARCH 2.5).
- [ ] T036 New Mojave tracks (RESEARCH 2.6).
- [ ] T037 Nho tracks (RESEARCH 2.7).
- [ ] T038 Inferno tracks (RESEARCH 2.8).
- [ ] T039 Forks and alternate routes
  - Support 3-exit tiles: the centerline takes the main route; cars may drive the other branch; the lap still
    counts only if the half-lap checkpoint was passed.
  Verify: unit test on a track with a fork: driving the alternate branch completes a lap.

- [ ] T040 Track features for all planets
  - Add turbo arrows, puddles and pickups to every track, following RESEARCH notes per planet (Drakonis first turbo
    arrows, Bogmire water, New Mojave oil, Nho snow banks and back-to-back jumps, Inferno lava and reverse arrows).
  Verify: unit test: every track has at least 2 money and 1 armor pickup; every feature sits on a road tile.

- [ ] T041 Surfaces and hazards in the sim
  - Planet surface grip (D5.2), slime and snow slow down, water and oil make cars slip, turbo boosts, reverse
    arrows push backwards, lava damages (tunable: 60 hp/s).
  Verify: unit tests for each hazard effect.

## Phase 6: the planets look right

- [ ] T042 Planet visual system
  - `src/render/planets/types.ts` with a `PlanetStyle` (palette, ground, road, rail, cliff, sky, props builder).
    `chem6.ts` implemented per RESEARCH 2.3: mustard ground, dark maroon road with grid, red-dotted rails, grey
    canister cliffs, tanks and silos, torches with flicker light, smoke plumes.
  Verify: e2e screenshot `latest-chem6.png`; pixelStats buckets > 20.

- [ ] T043 Drakonis look (RESEARCH 2.4).
- [ ] T044 Bogmire look (RESEARCH 2.5).
- [ ] T045 New Mojave look (RESEARCH 2.6).
- [ ] T046 Nho look (RESEARCH 2.7).
- [ ] T047 Inferno look (RESEARCH 2.8), emissive lava with bloom.
- [ ] T048 Car models
  - Replace the placeholder with one builder per car type (D9), paint colour, wheel and track animation, Havac
    hover glow. Silhouettes must differ clearly.
  Verify: e2e: a debug scene `?showroom=1` places all 5 cars in a row; screenshot `latest-cars.png`.

## Phase 7: presentation

- [ ] T049 HUD 1:1
  - SNES layout per D8: minimap top-left, three charge icons with numbers, LAPS n with armor spheres that turn red
    when low.
  Verify: e2e: values in the HUD match `snapshot()` after firing once and taking damage.

- [ ] T050 Events bus and announcer
  - `src/core/events.ts`; announcer speaks name + phrase (RESEARCH 7.1) with speechSynthesis, one line at a time,
    with priorities and a cooldown. Toggle in options.
  Verify: unit test: the event sequence of a scripted race produces the expected phrase list (start line,
  "Last lap", winner line) through a fake speech backend.

- [ ] T051 Music
  - Five procedural heavy-rock loops (D10), one per race theme, plus a menu loop. Volume and toggle in options.
  Verify: unit test that the sequencer schedules notes for 4 bars without errors using an OfflineAudioContext
  stub; e2e: options toggle switches music off.

- [ ] T052 Sound effects
  - Engine (pitch by speed), weapons, explosions, pickups, nitro, landing, rail scrape.
  Verify: unit test that each sim event maps to a sound id.

## Phase 8: modes

- [ ] T053 Two-player split screen (D8): P1 top, P2 bottom, Rip as the only twin.
- [ ] T054 Vs. Mode (RESEARCH 1.9).
- [ ] T055 Password system (RESEARCH 1.8): encode and decode, 12 characters, round-trip tests.

## Phase 9: the 2025 look

- [ ] T056 Environment map and materials: PMREM from a procedural sky per planet; car paint clearcoat; metal props.
- [ ] T057 Post-processing chain (D9): SSAO, UnrealBloom, OutputPass, toggles in options; keep 60 fps on the
  1280x720 smoke test frame (assert sim and render loop keep up in e2e).
- [ ] T058 Particles polish: tire smoke, skid marks, sparks, nitro flame, landing dust.
- [ ] T059 Photo mode with `three-gpu-pathtracer` on key P (accumulates samples on a frozen frame).

## Phase 10: balance

- [ ] T060 Lap time sanity: AI lap times per track within 15% of each other across cars of the same type.
- [ ] T061 Difficulty: Rookie / Veteran / Warrior AI parameters (aggression, line accuracy, fire rate).
- [ ] T062 Full championship smoke: scripted autopilot plays Chem VI B and A to advancement in a headless test.
