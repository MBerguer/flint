import * as THREE from 'three';
import { PLATEAU_BASE, PLATEAU_STEP } from '../data/tuning';
import { TILE, type TrackGeometry } from '../sim/track';
import { buildTrackMesh, type TrackStyle } from './trackMesh';

/** D4.4: plateau top = PLATEAU_BASE + level * PLATEAU_STEP world units above the ground plane (z = 0). */
export function plateauTop(level: number): number {
  return PLATEAU_BASE + level * PLATEAU_STEP;
}

export interface PlateauStyle extends TrackStyle {
  /** cliff side material, darker than the top */
  cliff: THREE.ColorRepresentation;
}

const GROUND_COLOR = 0x6b5a3f;
const GRID_TILES = 8;
const MARGIN_TILES = 2;

/** Ground plane at z = 0 covering the grid and extending into the horizon. */
export function buildGround(color: THREE.ColorRepresentation = GROUND_COLOR): THREE.Mesh {
  const size = (GRID_TILES + MARGIN_TILES * 6) * TILE;
  const cx = (GRID_TILES / 2) * TILE;
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(size, size),
    new THREE.MeshStandardMaterial({ color, roughness: 1 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(cx, 0, -cx);
  ground.receiveShadow = true;
  return ground;
}

interface TileBox {
  cx: number;
  cz: number;
  top: number;
}

/**
 * One plateau box per road tile of the authoring grid, from the ground (z = 0) up to the plateau top; a cell that
 * is not a road tile (`#` or `S`) is a gap and gets no block.
 */
function plateauTiles(track: TrackGeometry): TileBox[] {
  const grid = track.def.grid;
  const heights = track.def.heights;
  const boxes: TileBox[] = [];
  if (grid === undefined) return boxes;
  for (let row = 0; row < grid.length; row++) {
    const cells = grid[row];
    const line = cells === undefined ? '' : cells;
    for (let col = 0; col < line.length; col++) {
      const ch = line[col];
      if (ch !== '#' && ch !== 'S') continue;
      boxes.push({
        cx: (col + 0.5) * TILE,
        cz: (row + 0.5) * TILE,
        top: plateauTop(heights?.[`${row},${col}`] ?? 0),
      });
    }
  }
  return boxes;
}

/** One plateau box per road tile from ground (z = 0) to the plateau top, road ribbon from trackMesh on top; gaps get no block. */
export function buildPlateau(track: TrackGeometry, style: PlateauStyle): THREE.Group {
  const group = new THREE.Group();
  group.name = 'plateau';
  for (const tile of plateauTiles(track)) {
    const cliffMat = new THREE.MeshStandardMaterial({ color: style.cliff, roughness: 0.9 });
    const topMat = new THREE.MeshStandardMaterial({ color: style.road, roughness: 0.9 });
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(TILE, tile.top, TILE),
      [cliffMat, cliffMat, topMat, topMat, cliffMat, cliffMat],
    );
    box.position.set(tile.cx, tile.top / 2, tile.cz);
    box.castShadow = true;
    box.receiveShadow = true;
    group.add(box);
  }
  group.add(buildTrackMesh(track, style));
  return group;
}
