# Auditoría e Integración `rrr-boosty/extracted` vs Flint Racer (Three.js)

Comparativa sistemática contra `/Users/mberguer/src/rrr-boosty/extracted/` (ROM de Sega Genesis + proyecto Unity 6 de Progman Game).

## 1. Qué se adoptó e integró

| Recurso de `rrr-boosty/extracted` | Integración en Flint Racer | Beneficio |
|---|---|---|
| **Constantes físicas/geométricas de ROM** (`reference_scripts/cs/RRR_Info.cs`, `Obstacle.cs`) | [`src/data/tracks/romData.ts`](../src/data/tracks/romData.ts) (`ROM_CONSTANTS`) | Fija como fuente de verdad `BLOCK_SIZE_M = 27.1529`, `CATHETUS = 1.032796`, `CAM_ANGLE_DEG = 14.4775`, `HEIGHT_STEP_M = 0.8262` y `OBSTACLE_LATERAL_M = 6.75`. |
| **Geometría completa `8×8`, distancias exactas, cruces y saltos** de las 36 pistas (`tracks/all_tracks.json`, ROM #1..#36) | [`scripts/import-rom-tracks.mjs`](../scripts/import-rom-tracks.mjs) → [`src/data/tracks/romData.ts`](../src/data/tracks/romData.ts) + [`src/data/tracks/romTrackBuilder.ts`](../src/data/tracks/romTrackBuilder.ts) | Compila las 36 pistas 1:1 desde la grilla ROM (`0.884 u/m`, eliminando desvíos de +24% en `chem6-3` o -10% en `bogmire-1`), corrige los 3 `crossroads` planos (`bogmire-4`, `nho-2`, `inferno-1`), alinea los 16 acantilados unidireccionales (`hJump`/`vJump` → `T_Junction`) y los 14 saltos sobre vacío, y corrige el sentido inicial `E` de `newMojave-7` y `nho-7`. |
| **Bifurcaciones / atajos reales (`T_Junction`)** en `bogmire-2`, `newMojave-1` e `inferno-4` | `TrackGeometry.altBranches` en [`src/sim/track.ts`](../src/sim/track.ts), [`src/render/kits/kitHelpers.ts`](../src/render/kits/kitHelpers.ts) y [`src/ui/minimap.ts`](../src/ui/minimap.ts) | Ramales secundarios reales, transitables en física (`projectOnTrack`), renderizados en 3D con cordones abiertos en las bocas de unión y dibujados en el minimapa SNES. |
| **Perfiles de elevación 7-pt por bloque (`heights[0..6]`)** de las 36 pistas (`tracks/all_tracks.json`, ROM #1..#36) | [`scripts/import-rom-tracks.mjs`](../scripts/import-rom-tracks.mjs) → `ROM_TRACK_META.elev` aplicado en [`src/data/tracks/romTrackBuilder.ts`](../src/data/tracks/romTrackBuilder.ts) | Agrega ondulaciones reales de la ROM en las 36 pistas, respetando la regla `TrackBlock.cs` de curvas planas y manteniendo nivelados la grilla de largada, saltos y cruces en X/acantilado. |
| **Obstáculos exactos y carriles laterales** (`all_tracks.json` + `Obstacle.cs`: `leftOrDown / center / rightOrUp`) | `ROM_TRACK_META.hazards` consumido por [`src/data/tracks/snesHazards.ts`](../src/data/tracks/snesHazards.ts) (`buildSnesHazardsForTrack`) | Corrige los **5 obstáculos faltantes** detectados en la auditoría (`nho-4`: 3→4, `nho-5`: 4→5, `nho-6`: 4→5, `inferno-5`: 7→8, `inferno-7`: 6→7) y reemplaza offsets laterales estimados por los 3 carriles reales de la ROM (`±6.75m / 27.15m`). |
| **Paletas originales de los 6 planetas** (`palettes/palettes.json`) | [`src/data/romPalettes.ts`](../src/data/romPalettes.ts) (`ROM_PLANET_PALETTES`) | Preserva las tablas de 16 colores (frame 0) y `animFrames` de Chem VI, Drakonis, Bogmire, New Mojave, N.H.O. e Inferno como referencia verificable en tests y shaders. |

## 2. Qué se conservó de nuestra versión Three.js (y por qué)

| Recurso | Decisión | Motivo |
|---|---|---|
| **Modelos 3D de autos** (`models_3d/cars.fbx` vs `public/assets/models/*.glb`) | **Conservar los nuestros** | `cars.fbx` son prototipos low-poly de 300–1070 triángulos; nuestros `.glb` (93–273 KB c/u) tienen mucha mayor fidelidad PBR 2025. |
| **Bloques 3D de pista** (`models_3d/trackBlocks.fbx` vs `src/render/kits/*`) | **Conservar los nuestros** | `trackBlocks.fbx` usa quads planos de 6 triángulos; nuestros kits procedurales PBR incluyen cordones biselados, pinchos, acantilados unidireccionales y reflejos. |
| **Atlases 2D** (`textures/2dMap__1..6.png`, `cars.png`) | **Conservar los nuestros** | Son sprites isométricos 2D de baja resolución para modo overlay de Genesis; nuestro motor es 3D PBR completo. |
| **Cámara isométrica** (`CameraCar.cs` vs `src/render/camera.ts`) | **Conservar la nuestra** | `IsoCamera` ya ofrece proyección isométrica 2:1 exacta con look-ahead suave (`ISO_LOOKAHEAD_SECONDS = 0.25`) + modos `cinematic` y `chase`. |
| **Audio (música + voces + SFX)** (`audio/` vs `public/assets/custom-audio/` + `src/audio/`) | **Conservar el nuestro** | Ya contamos con 12 pistas de rock + 40 clips de voz de Larry Huffman en `public/assets/custom-audio/` (más música CC0 y SFX Web Audio deterministas para CI/headless sin dependencias de archivos con copyright en el repo). |

## 3. Verificación

- `npm run guards`: OK (todos los archivos `.ts` en `src/` bajo 400 líneas, cero casts prohibidos).
- `npm run typecheck`: OK (`tsc --noEmit` sin errores).
- `npm run test`: **24/24 suites, 135/135 tests** en verde (incluye [`tests/romData.test.ts`](../tests/romData.test.ts) verificando distancias ROM, 3 `crossroads` planos, 3 atajos `altBranches` transitables + invariantes de saltos, respawn y vueltas limpias < 30s en las 36 pistas).
- `npm run build`: OK (bundle de producción compilado limpiamente con Vite).
- **Playwright**: Auditoría visual en 6 pistas clave (`bogmire-2`, `bogmire-4`, `newMojave-1`, `nho-2`, `inferno-1`, `inferno-7`) con `Errors count: 0` en consola/página y capturas verificadas en `.run/shots/latest-rom-audit-*.png`.
