# State of Flint Racer

Last updated: Milestone M05 complete (Antigravity run).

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
    1. **Dirt Devil**: Dune buggy with tubular roll cage, oversized rear knobby tires, front bullbar, and high stance.
    2. **Marauder**: Muscular pickup truck with engine hood scoop blower, enclosed cabin, open cargo bed, and roll bar.
    3. **Air Blade**: Sleek aerodynamic low-wedge supercar with fighter-jet cockpit canopy and twin angled rear stabilizer fins.
    4. **Battle Trak**: Heavy armored combat vehicle with angular armor plating, commander cupola vision slit, and caterpillar tread track pods.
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
- **Testing & Gates:** `npm run verify` passes completely green:
  - Static guards (`scripts/guards.sh`)
  - TypeScript typechecking (`tsc --noEmit`)
  - Vitest unit tests (6 test suites, 29 tests pass)
  - Production build (`vite build`)
  - Playwright E2E tests (11 tests pass including `raceCombat.spec.ts`)

## What is Broken / Unpolished on Screen

- **Audio:** Completely silent; no music, SFX, or Larry announcer speech (M06).
- **Campaign / Breadth:** Only Track 1 on Chem VI is playable in race mode; missing planets 2-6 and garage economy loop (M07-M12).

## Next Milestone

- **M06: Sound and Larry** (procedural heavy-rock music loop, SFX for engine/weapons/explosions/pickups/nitro, Larry "Supermouth" announcer lines through speechSynthesis, unit tests mapping events to sounds/phrases, options screen to toggle/mute each).
