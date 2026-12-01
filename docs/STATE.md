# Flint Racer 2027 — State (`feat/nextgen-2027`)

## Completed Milestones (PS5-Grade WebGPU + TSL, 1:1 SNES Fidelity)

1. **Dual WebGPU + TSL Engine (`src/render/backend/`)**
   - Real `WebGPURenderer` + TSL PostProcessing (`GTAO`, per-pixel MRT `SSRNode` with `metalrough`, physical `BloomNode`, `CSMShadowNode` / 2048² shadows) with automatic WebGL2 fallback for headless CI.
   - Real GPU ping-pong temporal accumulation in Photo Mode (`src/render/backend/webgpuPathTracer.ts`).
2. **Hito 1 — 6 Dedicated 1:1 Planet Architectural Kits (`src/render/kits/`)**
   - **Chem VI**: clockwise straight start (`dir: 'W'`), silver riveted steel cylinders, bronze pillars, 3 red vertical lights, red up-arrow plaques, silver twin-cannon cyclops turret, warm ochre PBR canyon ground.
   - **N.H.O.** (`src/render/kits/nhoKit.ts`): beveled rectangular blue ice slabs with SSR, faceted irregular ice cliffs & shards, sculpted white snowbanks, detailed snow-draped alpine pines, soft snowfall.
   - **New Mojave** (`src/render/kits/newMojaveKit.ts`): dusty olive-terracotta desert road, stratified sandstone canyon cliffs & ledges, rustic iron rim posts, sculpted mesas, Saguaro cacti & desert skulls.
   - **Bogmire** (`src/render/kits/bogmireKit.ts`): wet swamp mud road with SSR puddles, mud embankments, tangled roots, mossy boulders & rotten timber curbs over reflective swamp water.
   - **Drakonis** (`src/render/kits/drakonisKit.ts`): dark violet alien composite road, sculpted bright purple organic edge bumps (`RESEARCH.md 2.4`), ribbed blue-grey alien cliff walls with cyan/red bio nodes, tentacled bio-pods & skeletal trees.
   - **Inferno** (`src/render/kits/infernoKit.ts`): dark volcanic hexagonal obsidian road with magma seams, fractured hexagonal basalt cliff columns with vertical lava fissures, jagged ember rims & molten lava ground.
   - **36/36 tracks** start-grid alignment verified by permanent unit test guard (`tests/tracks.test.ts`, `< 5°` diff & zero clipping for both 4P Classic and 6P Edition 2027).
   - **HUD Banner**: `READY... 3` raised to `top: 14px` in `src/ui/raceBanner.ts` so `4TH` is never occluded.
3. **Hito 2 — All 5 Hero-Grade `.glb` Vehicles + SSR Showroom**
   - Binary `.glb` models generated & loaded with caching (`public/assets/models/dirt_devil.glb`, `marauder.glb`, `air_blade.glb`, `battle_trak.glb`, `havac.glb`) via `src/render/glbCarLoader.ts`.
   - Glossy obsidian SSR showroom stage with metallic pedestals (`src/render/showroom.ts`).
4. **Hito 3 — Reactive Surface Particles, Combat & Progressive Destruction FX**
   - Zero-GC FBM fire/smoke/spark billboards (`src/render/particles.ts`), per-planet reactive surface spray, progressive damage smoke + sparks (`< 60%` and `< 30%` HP), ballistic wreck debris (`src/render/carDamageFx.ts`) and soft blast decals.
5. **Hito 4 — Live 3D Previews in Menus**
   - Live rotating 3D car turntables in Fast Eddie's Dealer (`src/ui/dealerView.ts`) and Gordo's Shop (`src/ui/livePreview3d.ts` + `src/ui/shopView.ts`), plus live rotating 3D planet globe in Space Travel (`src/ui/cutscenes.ts`).
   - 13 RRR OST MP3 tracks wired in `public/assets/custom-audio/music/`.
6. **Hito 5 — Deterministic Lockstep Input-Delay Netcode**
   - Tick-indexed `LockstepBuffer` with RTT-adaptive input delay and FNV-1a `computeStateChecksum` (`src/net/lockstep.ts`, `src/net/arenaRuntime.ts`).
   - Verified bit-for-bit Host/Guest parity over 180 ticks under 3-tick latency and out-of-order packets (`tests/onlineArena.test.ts`).

## Verification & Raw Combat Benchmark (Hito 6)

- **`npm run verify` (Run 1/2):** PASS (`guards`, `typecheck`, 20/20 Vitest / 110/110 tests, `vite build`, 30/30 Playwright E2E)
- **`npm run verify` (Run 2/2):** PASS (`guards`, `typecheck`, 20/20 Vitest / 110/110 tests, `vite build`, 30/30 Playwright E2E)
- **All 8 WebGPU Headed Captures Inspected:**
  - `.run/shots/latest-chem6-ps5.png`
  - `.run/shots/latest-drakonis-ps5.png`
  - `.run/shots/latest-bogmire-ps5.png`
  - `.run/shots/latest-newMojave-ps5.png`
  - `.run/shots/latest-nho-ps5.png`
  - `.run/shots/latest-inferno-ps5.png`
  - `.run/shots/latest-showroom-ps5.png`
  - `.run/shots/latest-combat-ps5.png`

### Raw `.run/bench-combat.json`

```json
{
  "timestamp": "2026-12-01T00:18:32.897Z",
  "resolution": "1920x1080",
  "programsBefore": 20,
  "programsAfter": 20,
  "maxFrameMs": 13.5,
  "warmupMaxMs": 83.5,
  "p99Ms": 11.3,
  "avgFps": 168,
  "slowFrames": []
}
```
