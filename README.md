# Flint Racer 2027

**A next-gen browser remake of *Rock n' Roll Racing* (SNES, 1993) — faithful 1:1 in tracks, rules, vehicles, HUD and planetary identity, remastered on a dual WebGPU + TSL / WebGL2 PBR engine.**

![Flint Racer 2027 — Chem VI Start Grid](docs/shots/chem6.png)

---

## Visual Showcase (Real GPU — WebGPU + TSL)

| Chem VI (Refinery) | N.H.O. (Glacial Ice) |
|---|---|
| ![Chem VI](docs/shots/chem6.png) | ![N.H.O.](docs/shots/nho.png) |

| New Mojave (Desert Canyon) | Bogmire (Swamp) |
|---|---|
| ![New Mojave](docs/shots/newMojave.png) | ![Bogmire](docs/shots/bogmire.png) |

| Drakonis (Alien Metropolis) | Inferno (Volcanic Core) |
|---|---|
| ![Drakonis](docs/shots/drakonis.png) | ![Inferno](docs/shots/inferno.png) |

| All 5 Hero-Grade `.glb` Vehicles (SSR Showroom) | Live Combat (FBM Fire, Sparks & SSR) |
|---|---|
| ![Showroom](docs/shots/showroom.png) | ![Combat](docs/shots/combat.png) |

---

## Highlights & Next-Gen Architecture

- **Dual WebGPU + TSL / WebGL2 Renderer (`src/render/backend/`):**
  - Native **WebGPU + Three Shading Language (TSL)** post-processing pipeline with **GTAO** (ambient occlusion), **per-pixel MRT Screen-Space Reflections (SSR)** keyed by `metalness`/`roughness`, physical **Bloom**, and **2048² CSM / PCFSoft shadows**, with automatic WebGL2 fallback for older browsers and headless CI.
  - Real GPU ping-pong temporal accumulation in **Photo Mode (`P`)** (`src/render/backend/webgpuPathTracer.ts`).
- **6 Dedicated 1:1 Planetary Track Kits (`src/render/kits/`):**
  - Every planet has its own bespoke architectural geometry, PBR materials (Albedo, Sobel Normal, Roughness, Metalness, AO, Emissive), sculpted props, and atmospheric weather:
    - **Chem VI:** Clockwise straight start (`dir: 'W'`), riveted brushed-silver steel cylinders, bronze pillars, 3 vertical red lights, red up-arrow plaques, armored silver twin-cannon turret, ochre PBR canyon floor.
    - **N.H.O.:** Rectangular beveled blue ice slabs with SSR, irregular faceted ice cliffs & shards, sculpted white snowbanks, detailed snow-draped alpine pines, and soft falling snow.
    - **New Mojave:** Dusty olive-terracotta tarmac, stratified sandstone canyon cliffs, rusty iron rim posts, stratified mesas, Saguaro cacti, and sculpted desert skulls.
    - **Bogmire:** Wet swamp mud with SSR puddles, mud embankments, tangled roots, mossy boulders, rotten timber curbs, and reflective blue-teal swamp water.
    - **Drakonis:** Dark violet alien composite road, sculpted bright purple organic edge bumps, ribbed blue-grey alien cliff walls with cyan/red bio nodes, tentacled bio-pods, and skeletal trees.
    - **Inferno:** Fractured hexagonal volcanic obsidian road with incandescent magma seams, stepped hexagonal basalt cliffs with vertical lava fissures, jagged ember rims, and glowing lava rivers.
- **All 36 Tracks Across 6 Worlds:** Closed, overpass-cleared, and guarded by an automated start-grid alignment test (`tests/tracks.test.ts`) verifying `< 5°` heading alignment and zero wall clipping for both 4-car Classic and 6-car Edition 2027 grids.
- **5 Hero-Grade `.glb` Vehicles (`public/assets/models/`):**
  - `dirt_devil.glb`, `marauder.glb`, `air_blade.glb`, `battle_trak.glb`, and `havac.glb` with clearcoat metallic paint, spinning axle-aligned wheels/treads, suspension roll/pitch/bounce, and an obsidian SSR Showroom (`?showroom=1&webgpu=1`).
- **Reactive Surface Particles & Progressive Destruction FX:**
  - Zero-GC camera-facing FBM fire, smoke, and spark billboards (`src/render/particles.ts`), per-planet surface spray (mud, ochre dust, snow, embers, slime), progressive damage smoke + sparks (`< 60%` / `< 30%` HP), ballistic wreck debris, and soft blast decals.
- **Live 3D Menus & Classic 16-Bit Flow:**
  - Full championship loop (Title → Players → Skill → 7 Drivers → Fast Eddie's Dealer → 5-Icon Hub → Gordo's Shop → Bay 2 → Space Travel → Podium & Passwords) with live rotating 3D vehicle bays in Dealer & Shop and a rotating 3D planet globe in Space Travel.
- **Deterministic 60 Hz Sim & Lockstep Online Arena (`src/net/lockstep.ts`):**
  - Pure, headless-testable simulation (`src/sim`) with tick-indexed **Lockstep Input-Delay** (`LockstepBuffer`), RTT-adaptive delay, FNV-1a state checksums, 2–6P WebRTC room codes, and spectator mode (`Tab`).
- **Audio & Haptics:**
  - Procedural V8 engine & announcer voice synthesis, local custom OST pack loader (`public/assets/custom-audio/music/`), spatial ducking, and Gamepad rumble haptics.

---

## Quick Start

### Prerequisites
- Node.js 18+ (tested on Node 22+)
- Modern browser with WebGPU (Chrome/Edge/Arc/Safari) or WebGL2

### Install & Run
```bash
npm install
npm run dev
```
Open **http://localhost:5173/** in your browser.

### Useful Direct URLs
| URL | Opens |
|---|---|
| `http://localhost:5173/?webgpu=1` | Full game with WebGPU + TSL enabled |
| `http://localhost:5173/?planet=chem6&webgpu=1` | Direct race on **Chem VI** |
| `http://localhost:5173/?planet=nho&webgpu=1` | Direct race on **N.H.O.** |
| `http://localhost:5173/?planet=new-mojave&webgpu=1` | Direct race on **New Mojave** |
| `http://localhost:5173/?planet=bogmire&webgpu=1` | Direct race on **Bogmire** |
| `http://localhost:5173/?planet=drakonis&webgpu=1` | Direct race on **Drakonis** |
| `http://localhost:5173/?planet=inferno&webgpu=1` | Direct race on **Inferno** |
| `http://localhost:5173/?showroom=1&webgpu=1` | Obsidian SSR **5-Car Showroom** |
| `http://localhost:5173/?split=1` | 2-Player vertical split-screen |

---

## Controls

### Keyboard

| Action | Player 1 | Player 2 (Split-Screen) |
|---|---|---|
| **Steer Left / Right** | `ArrowLeft` / `ArrowRight` | `A` / `D` |
| **Accelerate** | `ArrowUp` | `W` |
| **Brake / Reverse** | `ArrowDown` | `S` |
| **Fire Primary Weapon** | `/` (`Slash`) | `F` |
| **Drop Mine / Oil** | `.` (`Period`) | `G` |
| **Nitro Boost** | `Right Shift` | `Left Shift` |
| **Hard Turn** | `Q` | `E` |
| **Photo Mode (Path Tracer)** | `P` | — |
| **Pause / Options** | `Esc` | — |

### Gamepad (Xbox / DualSense / Standard)
- **Left Stick / D-Pad:** Steer & Throttle
- **A / Cross:** Accelerate · **X / Square:** Fire · **B / Circle:** Drop Mine · **Y / Triangle:** Nitro · **LB / RB:** Hard Turn

---

## Development, Testing & Benchmarks

```bash
# Full verification gate (guards, typecheck, 110 unit tests, Vite build, 30 Playwright E2E)
npm run verify

# Individual checks
npm run guards       # Enforces <=400 lines/file, no `as unknown as`, WebGPU isolation
npm run typecheck    # Strict TypeScript check
npm test             # 20 Vitest suites (110 unit tests, including 36-track & lockstep parity)
npm run build        # Production bundle
npm run bench:combat # 1080p real-GPU combat stress benchmark
```

### Measured Performance (1080p Real GPU — `bench:combat`)
- **Average FPS:** `168 fps`
- **Max Frame Time:** `13.5 ms` (`p99 = 11.3 ms`)
- **Slow Frames (> 50 ms):** `0`
- **Shader Program Stability:** `programsBefore = 20 === programsAfter = 20` (zero runtime recompiles)

---

## Project Structure

```text
src/
  sim/             Pure 60 Hz deterministic simulation (no Three.js, no DOM)
  data/tracks/     All 36 circuit definitions across 6 planets
  render/
    backend/       Dual WebGPU + TSL / WebGL2 renderer & temporal Photo Mode
    kits/          Dedicated 1:1 architectural track kits (nho, newMojave, bogmire, drakonis, inferno)
    planets/       Sculpted multi-part PBR props & world scenery
  net/             Deterministic Lockstep input-delay buffer & WebRTC Arena lobby
  audio/           Synth engine, announcer & custom OST pack loader
  ui/              16-bit arcade menus, live 3D Dealer/Shop/Travel previews & HUD
public/
  assets/models/   5 binary hero-grade .glb vehicle assets
  assets/custom-audio/  Local OST tracks & voice clips
tests/             20 Vitest suites (110 deterministic unit tests)
e2e/               30 Playwright E2E tests
```

---

## License

Created for the Flint Racer project. Original code and procedural/custom assets.
