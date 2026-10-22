# Flint Racer: spec

A local, single-player combat racing game inspired by Rock n' Roll Racing (SNES, 1993), rebuilt with a 2025 look.

## Tech

- Vite + TypeScript + Three.js (latest), running in the browser with `npm run dev`.
- Use the Three.js WebGPU renderer (`three/webgpu`) with a WebGL2 fallback.
- No backend, no accounts, no network calls at runtime. All assets are procedural (geometry, textures, sound).
- `npm run build` and `npx tsc --noEmit` must pass at all times.

## Game

- Isometric 3/4 camera that follows the player car, like the original.
- One closed track with ramps, jumps, banked turns and hazards (oil, mines).
- Player car plus 3 AI opponents that follow the racing line and fight.
- Weapons: forward shot (limited ammo), drop mine, nitro boost. Pickups on track: money, armor, ammo.
- Cars have armor. At zero armor the car explodes and respawns after 2 seconds.
- Race of 4 laps. HUD: lap, position, armor, ammo, nitro, minimap.
- Between races: a simple shop to upgrade engine, armor, tires, weapons with the money earned.
- Controls: arrows or WASD to drive, Space to fire, Shift for nitro, E to drop a mine. Gamepad if easy.

## The 2025 look

- Physically based materials, HDR, ACES or AgX tone mapping, bloom.
- Real-time reflections on cars and wet track (SSR or the best the renderer offers), ambient occlusion, soft shadows.
- Explosions with particles, light flashes and camera shake. Tire smoke and skid marks.
- A path-traced "photo mode" (key P) that accumulates samples on a frozen frame, if feasible.
- Procedural heavy-metal style music and SFX with the Web Audio API, plus an announcer made of short synthesized stings.

## How to work

- Work in small steps. After each step run `npx tsc --noEmit` and `npm run build`, fix errors, then `git commit`.
- Keep `PROGRESS.md` up to date: what works, what is next, known bugs.
- If something is too hard, ship a simpler version that works and note it in PROGRESS.md.
- Never stop to ask questions. Make a decision and continue.
