# Flint Racer: design

How this remake implements Rock n' Roll Racing. `docs/RESEARCH.md` says what the original does; this file says how
we build it. When RESEARCH.md has a number, we use it. When it has none, the number below is our choice, lives in
`src/data/tuning.ts`, and is marked (tunable).

## 1. Fidelity rules

- 1:1 in structure, rules, economy, track layouts, car roster, weapons, HUD layout, screen flow and announcer lines.
- Original assets only: all geometry, textures and music are procedural or written by us. Never copy sprites, maps
  or audio from the original. Song titles in RESEARCH.md are references for style only.
- The look is the original's isometric world rendered with modern lighting (section 9), never a different camera.

## 2. Units and coordinates

- 1 world unit is about 1 metre. `TILE = 24` world units (one cell of the 8x8 track grid).
- Car body: 3.2 long, 1.8 wide, about 1.1 tall. Road width on a tile: 0.6 * TILE (14.4) unless a track says
  otherwise. The plateau top under a road tile is the full TILE.
- Sim space: ground plane (x, y), height z. Grid cell (row, col) has its centre at
  `x = (col + 0.5) * TILE`, `y = -(row + 0.5) * TILE`. Row 0 is the far edge of the minimap.
- three.js space is y-up: sim (x, y, z) maps to three (x, z, -y) through `toThree()` (src/render/coords.ts).
- Heading: radians, counter-clockwise from +x. Heading 0 means "towards higher col".
- With the camera of section 8, grid cell (0, 0) is the top corner of the on-screen diamond, as in the original.

## 3. Architecture

```
src/core     loop (fixed 60 Hz), input, rng, events
src/sim      pure game logic, no three.js, no DOM: track, car physics, race, weapons, ai, economy, season
src/data     plain data: tracks, planets, cars, drivers, parts, weapons, tuning, announcer lines
src/render   three.js: renderer, camera, track and plateau meshes, cars, props, fx, post-processing
src/ui       DOM overlays: HUD, menus, shop, results
src/audio    Web Audio music and SFX, announcer
src/debug.ts window.__game test hooks
```

- The sim advances only in `step(dt)` with dt = 1/60. Same seed + same inputs = same race, bit for bit.
- Sim state is plain objects. Rendering reads it every frame and never writes to it.
- The sim emits events (`lap`, `kill`, `pickup`, `warp`, `jump`, `spin`, `finish`, ...) through `src/core/events.ts`;
  the announcer, audio and fx subscribe to them. Tests assert on events.
- Screens are a small state machine in `src/ui/flow.ts`: title, players, difficulty, driver select, dealer, hub,
  shop, bay 2, options, race, results, planet travel, password.

## 4. Tracks

### 4.1 Authoring format

Each track is a `TrackSpec` in `src/data/tracks/<planet>-<n>.ts`:

```ts
{
  id: 'chem6-1', planet: 'chem6', name: 'Chem VI 1',
  grid: [            // 8 strings of 8 chars, copied from RESEARCH.md section 2
    '########',
    '#......#', ...
  ],
  start: { row: 7, col: 2, dir: 'E' },   // start/finish tile and the race direction on it (N/E/S/W on the grid)
  width: 0.6,                            // road width in tiles (optional)
  heights: { '0,3': 1, '0,4': 1 },       // plateau level per tile, in levels of 0.25 TILE (optional, default 0)
  features: [                            // optional, see 4.3
    { kind: 'turbo', row: 0, col: 5 },
  ],
}
```

Grid characters: `#` road, `S` road with the start line, `.` empty. A `.` between two road tiles in a straight line
is a chasm the cars jump. Where RESEARCH.md notes extraction artifacts, fix the grid by hand and say so in a comment.

### 4.2 From grid to centerline

`src/sim/trackGrid.ts` converts a TrackSpec to the `Piece[]` list that `buildTrack()` (src/sim/track.ts) already
understands:

1. Start on the start tile, facing `start.dir`. The turtle starts at the tile's entry edge midpoint.
2. On each tile look at the exits. Straight tile: one `straight` piece of len 1. Corner tile (exits on two adjacent
   sides): one `turn` of 90 degrees with radius 0.5. Crossing (4 exits): go straight through. Fork (3 exits): go
   straight if possible, else take the turn; alternate routes come later (backlog).
3. If the tile ahead is `.` and the tile after it is road in the same line, emit a `gap` piece of len 1 and continue.
4. A change of `heights` between two consecutive tiles turns the second one into a `slope` piece.
5. Stop when back on the start tile with the start direction. Fail loudly (throw) if the walk dead-ends, revisits a
   tile in the same direction before closing, or exceeds 64 steps.

The test for every track: the walk closes (`closureError < 0.05`), visits every road tile at least once, and the
number of steps matches the road tile count plus crossings.

### 4.3 Features

`turbo` (red arrows, speed boost), `reverse` (Inferno, pushes backwards), `puddle` (planet hazard), `money`,
`armor`, each at a tile with an optional `lateral` offset in road widths (-0.5..0.5) and `along` (0..1).
Pickups respawn 10 s after being taken (tunable; the original's rule is unknown).

### 4.4 Plateau, cliffs and falling

- Every road tile sits on a plateau block. Plateau top = 14 + level * 6 world units above the ground plane (z = 0); see docs/ART-TARGET.md.
- Rails line both road edges except across gaps. Cars collide with rails (section 5.4).
- Leaving the plateau top (over a gap without enough speed, or launched sideways off a ramp) means falling: the car
  drops, takes 1 armor sphere of damage, and respawns after 1.5 s (tunable) on the centerline at the last tile it was
  on before falling, facing the race direction, at zero speed.

## 5. Driving model (all tunable, starting values in src/data/tuning.ts)

### 5.1 State per car

position (x, y, z), velocity (vx, vy, vz), heading, angular velocity, grounded flag, armor, charges, lap data.

### 5.2 Forces

- Throttle accelerates along the heading: `accel = 26 u/s^2` base. Top speed `vmax = 38 u/s` base.
- Drag and rolling resistance make the car coast down when off throttle; brake decelerates at 40 u/s^2.
- Steering rotates the heading at `turnRate = 2.6 rad/s` scaled down above 70% of vmax (to 1.9 rad/s).
- Hard turn (L/R on SNES, `KeyQ`/`KeyE` here) doubles turn rate and costs 15% more speed than a normal turn.
- Grip: the lateral (sideways) velocity decays towards zero at `grip = 7 /s` on asphalt. Low grip makes the car
  slide in corners, which is the original's feel. Surface multipliers: asphalt 1.0, mud 0.6, ice 0.25, stone 0.9.
- Each skill +1 and each part level adds a multiplier (tunable): Acceleration +12% accel, Top Speed +8% vmax,
  Cornering +15% grip and +8% turn rate, Jumping -40% landing bounce and -30% landing speed loss.
  Engine level: +10% accel and +7% vmax per level, and -5% grip per level. Tires: +12% grip per level.
  Shocks: -20% landing bounce per level.
- Car types change the base (tunable): Dirt Devil 0.88x vmax, 1.1x grip. Marauder 0.95x vmax, 0.95x grip.
  Air Blade 1.12x vmax. Battle Trak 1.15x vmax, 1.6x grip, immune to oil. Havac 1.25x vmax, ignores surface grip,
  immune to oil, still slowed by slime and snow.

### 5.3 Height, slopes, jumps

- Grounded cars follow the plateau height. Going over a slope crest faster than 20 u/s makes the car airborne with
  the vertical speed it had on the slope.
- Gravity 30 u/s^2. In the air there is no steering and no throttle. Landing applies speed loss and bounce
  (reduced by Jumping and Shocks).
- Jump Jets: instant vertical speed of 11 u/s while grounded.
- Nitro: for 1.2 s, accel x2.5 and vmax x1.35.

### 5.4 Collisions

- Rails: reflect the velocity component into the rail with restitution 0.3, lose 25% speed, small damage above
  25 u/s impact speed.
- Car to car: circle colliders of radius 1.4, impulse exchange with restitution 0.4. Damage to both cars grows with
  relative speed. A car hit from behind gains speed (the original's bump boost).

## 6. Race rules

- 4 cars, 4 laps. Grid: 2 x 2 behind the start line. Lap counts when the car crosses the start line going forward
  after passing a checkpoint at half lap (stops cheating via shortcuts).
- Position: by laps completed, then progress along the centerline.
- Start: 3 s countdown with Larry's "The stage is set, the green flag drops!" or "Let the carnage begin!".
- Finish: race ends for a car at lap 4; the race ends when the player finishes and the rest get placed by progress.
- Points and prize money: RESEARCH.md 1.4. Kill bonus $1,000, money pickup $1,000, lapping bonus $5,000.
- All weapon charges refill at the end of each lap.

## 7. Weapons and damage (tunable numbers, RESEARCH.md has none)

- Armor: 3 spheres on a new car, +1 per armor level, 1 sphere = 100 hp.
- Plasma Rifle: projectile 70 u/s, 40 hp. Rogue Missile: 60 u/s, gentle homing, 120 hp. Sundog Beam: 35 u/s,
  strong homing on the nearest rival, 50 hp. Slip Sauce: oil patch that spins cars for 0.8 s, stays until hit.
  Bear Claw Mine: 90 hp, stays until hit. KO Scatter Pack: 3 mines of 50 hp in a spread, last 8 s.
- Destroyed car: explosion, 2 s wait, respawn on the centerline at the same progress, full armor.
- Weapons never damage their owner; the owner's own mines do.

## 8. Camera and HUD

- Orthographic isometric camera: azimuth 45 degrees, elevation atan(0.5) (2:1 pixel isometric). It follows the
  player's car with light smoothing and a look-ahead of 0.25 s of velocity. About 2.5 tiles fit vertically.
- 1P HUD (SNES layout): minimap top-left with coloured dots per car; top centre: charges for forward weapon, drop
  weapon and boost (icon + number); top right: "LAPS n" with armor spheres below it; a small position number
  floats above each car.
- 2P: horizontal split, P1 top, P2 bottom, each with its own HUD and camera.

## 9. Look ("1993 layout, 2025 rendering")

- Renderer: three.js WebGLRenderer (WebGL2). No WebGPU: the post-processing we use is WebGL-only.
- Lighting: one directional sun with soft shadows, hemisphere fill, an environment map made with PMREM from a
  procedural sky per planet so metal and paint reflect. ACES tone mapping, sRGB output.
- Post-processing chain (EffectComposer): RenderPass, then SSAO (subtle), then UnrealBloom for emissive things
  (weapons, turbo arrows, lava, lights), then OutputPass. Each pass can be toggled in options for speed.
- Planets: each has a palette, ground material, road material, rail style, cliff style and props, all procedural,
  following RESEARCH.md section 2 for that planet. Planet visuals live in `src/render/planets/<planet>.ts`.
- Cars: low-poly but detailed models built from three.js primitives, one builder per car type, with a silhouette
  that reads at the camera distance: Dirt Devil a buggy with roll cage and big wheels; Marauder a muscle-car
  pickup; Air Blade a low wedge with fins; Battle Trak a tank-like body on tracks; Havac a hovercraft disc with
  side pods and a glow underneath. Paint colour per driver choice, AI colours per RESEARCH.md 3.2.
- FX: muzzle flash, projectile trails, explosions with fireball, debris and point light, tire smoke, skid marks,
  sparks on rail hits, nitro flame, dust on landing, smoke when armor is low.
- Photo mode (late): `three-gpu-pathtracer` renders the frozen frame with real path tracing.

## 10. Audio

- Music: original procedural heavy-rock loops in Web Audio (distorted power chords, bass, drums), five pieces whose
  mood follows the five SNES songs. Music continues under the announcer.
- Announcer: the phrases of RESEARCH.md 7.1, spoken with the browser's `speechSynthesis`, as name clip + phrase.
  Triggers come from sim events. It can be turned off in options.
- SFX: engine pitch follows speed, weapon fire, explosions, pickups, nitro, landing, rail scrape.

## 11. Testing

- `npm run verify` is the only definition of done (AGENTS.md).
- Sim features get Vitest tests that run races headless: build a world, feed scripted inputs, step N times, assert.
- Visible features get Playwright tests through `window.__game`: start a race on a given track, drive with
  `setInput`, assert on `snapshot()`, check `pixelStats()`, save a screenshot to `.run/shots/latest-<name>.png`.
