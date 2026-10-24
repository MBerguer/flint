# State of Flint Racer

Last updated: Milestone M01 audit (Antigravity run).

## What Works

- **Simulation & Determinism:** Pure sim layer (`src/sim`) running at fixed 60 Hz with seeded RNG. No DOM or Three.js dependencies in sim.
- **Track & Plateau Mesh:** Chem VI track 1 (`CHEM6_1`) geometry builds correctly into an 8x8 track grid with elevation slopes and chasm gaps. Plateau cliff walls drop down cleanly to the ground plane.
- **Start Grid & Cars on Screen:** All 4 cars are instantiated and rendered on screen with distinct paint colors per RESEARCH 3.2:
  - Car 1: Player (Red `#ff3b30`)
  - Car 2: Rip (Grey `#8f9297`)
  - Car 3: Shred (Brown `#7a4a21`)
  - Car 4: Local driver (Deep purple `#6a2d8f`)
  Position number sprites float above each car and update dynamically.
- **Race Flow & AI Autopilot:** Countdown sequence, lap counting with checkpoints, finish line detection, and results overlay with point awards (400, 200, 100, 0).
- **Minimap & UI:** Canvas-based 8x8 minimap correctly tracks car dots along the course.
- **Verification & Testing:** `npm run verify` passes completely green:
  - Static guards (`scripts/guards.sh`)
  - TypeScript typechecking (`tsc --noEmit`)
  - Unit tests (`vitest run` - 6 test suites, 29 tests pass)
  - Production build (`vite build`)
  - E2E smoke and visual probe tests (`playwright test` - 8 tests pass)

## What is Broken / Unpolished on Screen

- **Car Models:** Cars are primitive box geometries with cylinders for wheels. Need proper 3D vehicle models with distinct silhouettes for the 5 car types.
- **Driving Physics & Camera:** Acceleration and turning are rudimentary; lack the characteristic SNES drift/slide through turns, snappy response, rail bounces, and responsive camera framing (target ~2.5 tiles visible with smooth follow).
- **Chem VI Aesthetic:** Ground is a flat ochre polygon; road is a dark grey ribbon without the faint grid texture, red-dotted guard rails, or industrial props (silos, torches, smoke).
- **Weapons & Combat:** No projectile firing, mines, boost trails, pickups (money, armor), or damage/explosion states.
- **HUD Layout:** Only basic minimap and results popup; missing SNES-style armor spheres, lap indicators, and weapon ammo icons.
- **Audio:** Completely silent; no music, SFX, or Larry announcer speech.

## What is Missing for the Vertical Slice

- **M02 Driving feel and camera:** Tune physics for snappy acceleration, drift slides, jump trajectories, and full lap test (15s–40s).
- **M03 Real car models:** Integrate 5 distinct car models (CC0 or code-built low-poly) and showroom mode (`?showroom=1`).
- **M04 Chem VI looks like Chem VI:** Authentic textures, red-dotted rails, silos, torches with flickering lights, soft shadows, and subtle post-processing.
- **M05 A real race:** 3 fighting AI cars, weapons (forward weapon, mines, nitro boost), armor damage, pickups, and SNES-layout HUD.
- **M06 Sound and Larry:** Procedural rock music, SFX, and Larry "Supermouth" announcer synthesis.

## Next Milestone

- **M02: Driving feel and camera**
