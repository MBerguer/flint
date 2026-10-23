import * as THREE from 'three';
import { LEVEL_IN_TILES, TILE, type TrackGeometry, type TrackSample } from '../sim/track';
import { buildTrackMesh, type TrackStyle } from './trackMesh';

/** D4.4: plateau top = 6 + level * 6 world units above the ground plane (z = 0). */
export function plateauTop(level: number): number {
  return level * LEVEL_IN_TILES * TILE;
}

export interface PlateauStyle extends TrackStyle {
  /** cliff side material, darker than the top */
  cliff: THREE.ColorRepresentation;
}

const GROUND_COLOR = 0x6b5a3f;
const GRID_TILES = 8;
const MARGIN_TILES = 2;

/** Ground plane at z = 0 covering the 8x8 grid plus a margin of 2 tiles. */
export function buildGround(): THREE.Mesh {
  const size = (GRID_TILES + MARGIN_TILES * 2) * TILE;
  const cx = (GRID_TILES / 2) * TILE;
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(size, size),
    new THREE.MeshStandardMaterial({ color: GROUND_COLOR, roughness: 1 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(cx, 0, cx);
  return ground;
}

interface TileBox {
  cx: number;
  cz: number;
  width: number;
  top: number;
}

/** One box per road tile: a chunk of consecutive road samples ends at a gap or after one tile of road. */
function roadTiles(track: TrackGeometry): TileBox[] {
  const boxes: TileBox[] = [];
  let chunk: TrackSample[] = [];
  let dist = 0;
  const flush = () => {
    if (chunk.length === 0) return;
    const first = chunk[0]!;
    const last = chunk[chunk.length - 1]!;
    boxes.push({
      cx: (first.pos.x + last.pos.x) / 2,
      cz: -(first.pos.y + last.pos.y) / 2,
      width: last.width,
      top: plateauTop(Math.round(last.z / (LEVEL_IN_TILES * TILE))),
    });
    chunk = [];
    dist = 0;
  };
  for (const s of track.samples) {
    if (s.gap) {
      flush();
      continue;
    }
    const last = chunk[chunk.length - 1];
    const d = last === undefined ? 0 : Math.hypot(s.pos.x - last.pos.x, s.pos.y - last.pos.y);
    if (chunk.length > 0 && dist + d > TILE) flush();
    chunk.push(s);
    dist += d;
  }
  flush();
  return boxes;
}

/** One plateau box per road tile from ground (z = 0) to the plateau top, road ribbon from trackMesh on top; gaps get no block. */
export function buildPlateau(track: TrackGeometry, style: PlateauStyle): THREE.Group {
  const group = new THREE.Group();
  group.name = 'plateau';
  for (const tile of roadTiles(track)) {
    if (tile.top <= 0) continue;
    const cliffMat = new THREE.MeshStandardMaterial({ color: style.cliff, roughness: 0.9 });
    const topMat = new THREE.MeshStandardMaterial({ color: style.road, roughness: 0.9 });
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(TILE, tile.top, tile.width),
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
