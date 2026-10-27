# Visual Comparison Log

## V01: Chem VI Side-by-Side Reference Comparison

### References
- **Situation 1 (Start Grid):** `docs/reference/snes-start-grid.png` vs `.run/shots/latest-ref-start.png`
- **Situation 2 (Mid-Race Action):** `docs/reference/snes-race-hd.webp` vs `.run/shots/latest-ref-action.png`
- **Situation 3 (2P Split Screen):** `docs/reference/snes-2p.png` vs `.run/shots/latest-ref-2p.png`

---

### Initial Differences Observed (from Review 2 Brief)
1. **Red studs and lights read orange** due to ACESFilmic tone-mapping color desaturation.
2. **Missing corner gun turrets** with armored dome, dual cannon barrels and red eye sensor.
3. **Missing tall pylons / canister plaques with red up-arrow sign** (`↑`).
4. **No grey smoke trail from damaged cars** during race action.
5. **2P split screen lacked a second minimap** for Player 2 at the top-left of the bottom viewport.
6. **Ground far below lacked industrial props** (storage silos, horizontal tanks, pipe racks).

---

### Resolution & Verification
1. **Fixed Red Studs & Column Lights:**
   - Switched emissive hue to deep ruby red (`0xd90015`), adjusted `emissiveIntensity` to 1.1–1.2 with rich base color (`0x660000`).
   - Studs and column lights now read saturated crimson red across all frames without clipping to orange.
2. **Corner Gun Turrets Added (`src/render/trackDecorations.ts`):**
   - Implemented heavy cylindrical base collar, hemisphere turret dome, twin cannon barrels with muzzle rings, and red sensor visor eye.
   - Positioned overlooking the outer curbs and start straight, prominently visible in `latest-ref-start.png` and `latest-ref-action.png`.
3. **Red Up-Arrow Sign Plaques Added (`src/render/trackDecorations.ts`):**
   - Procedural pixel up-arrow plaque texture applied to wall canisters along straightaways.
   - Clearly visible on the inner wall canister in `latest-ref-start.png`, `latest-ref-action.png`, and `latest-ref-2p.png`.
4. **Damage Smoke Trail Added (`src/render/particles.ts` & `src/main.ts`):**
   - Added `emitDamageSmoke` spawning billowing fluffy light-grey smoke puffs behind any car whose armor is depleted.
   - Disabled frustum culling on particle instanced mesh to ensure particles render reliably regardless of camera follow target.
   - Volumetric smoke trail clearly billows behind damaged vehicles in `latest-ref-action.png` matching `snes-race-hd.webp`.
5. **Dual 2P Minimaps & HUD (`src/ui/minimap.ts` & `src/ui/hud.ts` & `src/main.ts`):**
   - Added second minimap canvas `#minimap-p1` positioned at `top: calc(50% + 8px); left: 8px;`.
   - Updated Player 2 HUD with `padding: 0 22px 0 190px;` so charge counters align cleanly beside the minimap.
   - Both viewports in `latest-ref-2p.png` now display full individual SNES HUD and live minimap.
6. **Industrial Ground Props (`src/render/planets/chem6.ts`):**
   - Populated mustard ground plane with cylindrical silos, horizontal saddle tanks with red hazard stripes, and industrial pipe racks.
   - Extended ground plane coverage to eliminate void boundaries.

### Comparison Outcome
- [x] All 6 first-second visual differences resolved.
- [x] `latest-ref-start.png` faithfully matches `snes-start-grid.png` in framing, track kit, vehicles, turret, and HUD.
- [x] `latest-ref-action.png` faithfully matches `snes-race-hd.webp` in side-by-side action, billowing smoke puffs, and rank labels.
- [x] `latest-ref-2p.png` faithfully matches `snes-2p.png` with independent dual viewports, dual HUDs, and dual minimaps.
- [x] No first-second differences remain for V01.
