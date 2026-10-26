# State of Flint Racer

Last updated: Milestone M02 complete (Antigravity run).

## What Works

- **Simulation & Determinism:** Pure sim layer (`src/sim`) running at fixed 60 Hz with seeded RNG. Deterministic physics, height elevation, and slopes.
- **Driving Feel & Slopes (M02):**
  - Responsive acceleration, braking, and steering.
  - Cornering drift dynamics where lateral velocity persists during hard turns and decays smoothly.
  - Accurate rail collision restitution and speed loss.
  - True 3D track elevation: cars follow slope gradients smoothly (`roadZ = PLATEAU_BASE + proj.z`), launch over crests/chasms, and lose speed on landing.
  - Autopilot navigation tuned for competitive racing lines (~24-32s lap times).
- **Camera (M02):**
  - Authentic SNES isometric perspective: 2:1 pixel aspect (`ISO_ELEVATION = atan(0.5)`), 45-degree azimuth.
  - Framing set to ~2.5 tiles visible (`viewHeight = 60`).
  - Smooth follow with velocity lookahead and anti-desync bounding.
- **Track & Plateau Mesh:** Chem VI track 1 (`CHEM6_1`) geometry builds correctly into an 8x8 track grid with elevation slopes and chasm gaps. Road mesh dynamically slopes up ramps without vertical stair-stepping artifacts.
- **Cars on Screen:** All 4 cars rendered in distinctive colors per RESEARCH 3.2:
  - Car 1: Player (Red `#ff3b30`)
  - Car 2: Rip (Grey `#8f9297`)
  - Car 3: Shred (Brown `#7a4a21`)
  - Car 4: Local driver (Deep purple `#6a2d8f`)
  Position number sprites float above each car and update dynamically.
- **Race Flow:** Countdown sequence, lap counting with checkpoints, finish line detection, and results overlay with point awards (400, 200, 100, 0).
- **Testing & Gates:** `npm run verify` passes completely green:
  - Static guards (`scripts/guards.sh`)
  - TypeScript typechecking (`tsc --noEmit`)
  - Vitest unit tests (6 test suites, 29 tests pass)
  - Production build (`vite build`)
  - Playwright E2E tests (9 tests pass, including `e2e/lap.spec.ts`)

## What is Broken / Unpolished on Screen

- **Car Models:** Cars are primitive box geometries with cylinders for wheels. Need proper 3D vehicle models with distinct silhouettes for the 5 car types (M03).
- **Chem VI Aesthetic:** Ground is a flat ochre polygon; road is a dark grey ribbon without the faint grid texture, red-dotted guard rails, or industrial props (silos, torches, smoke) (M04).
- **Weapons & Combat:** No projectile firing, mines, boost trails, pickups (money, armor), or damage/explosion states (M05).
- **HUD Layout:** Only basic minimap and results popup; missing SNES-style armor spheres, lap indicators, and weapon ammo icons (M05).
- **Audio:** Completely silent; no music, SFX, or Larry announcer speech (M06).

## Next Milestone

- **M03: Real car models** (Replace box cars with 5 distinctive car silhouettes, CC0 / procedural low-poly, showroom mode `?showroom=1`).
