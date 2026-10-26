# State of Flint Racer

Last updated: Milestone M03 complete (Antigravity run).

## What Works

- **Simulation & Determinism:** Pure sim layer (`src/sim`) running at fixed 60 Hz with seeded RNG. Deterministic physics, height elevation, and slopes.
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
    1. **Dirt Devil**: Dune buggy with tubular roll cage, oversized rear knobby tires, front bullbar, and high clearance stance.
    2. **Marauder**: Muscular pickup truck with prominent engine hood scoop blower, enclosed cabin, open cargo bed, and roll bar.
    3. **Air Blade**: Sleek aerodynamic low-wedge supercar with fighter-jet cockpit canopy and twin angled rear stabilizer fins.
    4. **Battle Trak**: Heavy armored combat vehicle with angular armor plating, commander cupola vision slit, and caterpillar tread track pods with chrome road rollers.
    5. **Havac**: Futuristic hovering saucer disc with bubble dome, twin flank propulsion thruster pods, and glowing cyan underside levitation ring.
  - **Showroom Mode (`?showroom=1`):** Complete interactive showroom scene (`src/render/showroom.ts`) displaying all 5 vehicles on a rotating presentation platform with vibrant color themes.
  - Race grid accurately spawns Dirt Devils for early contenders and Marauder for local planet champions per RESEARCH 4.1.
- **Track & Plateau Mesh:** Chem VI track 1 (`CHEM6_1`) geometry builds correctly into an 8x8 track grid with elevation slopes and chasm gaps. Road mesh dynamically slopes up ramps without vertical stair-stepping artifacts.
- **Testing & Gates:** `npm run verify` passes completely green:
  - Static guards (`scripts/guards.sh`)
  - TypeScript typechecking (`tsc --noEmit`)
  - Vitest unit tests (6 test suites, 29 tests pass)
  - Production build (`vite build`)
  - Playwright E2E tests (10 tests pass, including `e2e/showroom.spec.ts`)

## What is Broken / Unpolished on Screen

- **Chem VI Aesthetic:** Ground is a flat ochre polygon; road is a dark grey ribbon without the faint grid texture, red-dotted guard rails, or industrial props (silos, torches, smoke) (M04).
- **Weapons & Combat:** No projectile firing, mines, boost trails, pickups (money, armor), or damage/explosion states (M05).
- **HUD Layout:** Only basic minimap and results popup; missing SNES-style armor spheres, lap indicators, and weapon ammo icons (M05).
- **Audio:** Completely silent; no music, SFX, or Larry announcer speech (M06).

## Next Milestone

- **M04: Chem VI looks like Chem VI** (Planet look per RESEARCH 2.3: mustard ground, dark maroon road with faint grid, red-dotted rails, grey canister cliffs, silos, flaming torches with flickering light, smoke; modern rendering per DESIGN 9: soft shadows, bloom, environment lighting).
