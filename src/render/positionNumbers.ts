import * as THREE from 'three';
import '@fontsource/press-start-2p/400.css';
import { placeOf } from '../sim/race';
import type { CarState } from '../sim/car';

/** Screen-space bounding box in pixels for a position badge. */
export interface LabelScreenBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * The race position over each car, like the original's pink "2ND" (docs/ART-TARGET.md "Cars"): pixel font with a
 * dark outline, floating above the roof, and updated every frame as places change.
 */
export interface PositionNumberHandle {
  sprites: THREE.Sprite[];
  boxes: LabelScreenBox[];
}

/** Height of the label above the road under the car, in world units (the cars are about 2.5 tall). */
const ABOVE_CAR = 3.6;
const LABEL_W = 3.0;
const LABEL_H = 1.1;
const ORDINALS = ['1ST', '2ND', '3RD', '4TH'];

let fontReady = false;
void document.fonts?.load(`32px 'Press Start 2P'`).then(() => {
  fontReady = true;
});

function labelTexture(text: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 192;
  c.height = 64;
  const g = c.getContext('2d')!;
  g.font = `36px 'Press Start 2P', monospace`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineWidth = 8;
  g.strokeStyle = '#1a0010';
  g.strokeText(text, 96, 34);
  g.fillStyle = '#ff5fa8';
  g.fillText(text, 96, 34);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

let textures: THREE.CanvasTexture[] = ORDINALS.map(labelTexture);
let texturesUseFont = false;

export function buildPositionNumbers(cars: CarState[]): PositionNumberHandle {
  const sprites = cars.map(() => {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: textures[0], transparent: true, depthTest: false }));
    sprite.scale.set(LABEL_W, LABEL_H, 1);
    sprite.renderOrder = 10;
    return sprite;
  });
  const boxes = cars.map(() => ({ x: 0, y: 0, width: 0, height: 0 }));
  return { sprites, boxes };
}

export function updatePositionNumbers(
  handle: PositionNumberHandle,
  cars: CarState[],
  camera?: THREE.Camera,
  viewportWidth = typeof window !== 'undefined' ? window.innerWidth || 800 : 800,
  viewportHeight = typeof window !== 'undefined' ? window.innerHeight || 600 : 600,
): void {
  // repaint once the pixel font has loaded, so the first frames do not keep the fallback font
  if (fontReady && !texturesUseFont) {
    textures = ORDINALS.map(labelTexture);
    texturesUseFont = true;
  }

  for (let i = 0; i < handle.sprites.length; i += 1) {
    const sprite = handle.sprites[i]!;
    const tex = textures[Math.min(3, Math.max(0, placeOf(cars, i) - 1))]!;
    if (sprite.material.map !== tex) {
      sprite.material.map = tex;
      sprite.material.needsUpdate = true;
    }
  }

  if (!camera) {
    for (let i = 0; i < handle.sprites.length; i += 1) {
      const car = cars[i]!;
      handle.sprites[i]!.position.set(car.pos.x, car.z + ABOVE_CAR, -car.pos.y);
    }
    return;
  }

  const cam = camera as THREE.OrthographicCamera;
  const viewW = Math.max(1, (cam.right ?? 8.5) - (cam.left ?? -8.5));
  const viewH = Math.max(1, (cam.top ?? 8.5) - (cam.bottom ?? -8.5));
  const boxW_ndc = (LABEL_W * 2) / viewW;
  const boxH_ndc = (LABEL_H * 2) / viewH;
  const boxW_px = (LABEL_W / viewW) * viewportWidth;
  const boxH_px = (LABEL_H / viewH) * viewportHeight;

  // Process cars in place order so the leader's label stays lowest/closest to the car
  const indices = cars.map((_, i) => i);
  indices.sort((a, b) => placeOf(cars, a) - placeOf(cars, b));

  interface PlacedNdc {
    ndcX: number;
    ndcY: number;
  }
  const placed: PlacedNdc[] = [];

  for (const idx of indices) {
    const car = cars[idx]!;
    const sprite = handle.sprites[idx]!;
    let extraY = 0;
    const testPos = new THREE.Vector3();

    for (let step = 0; step < 12; step++) {
      testPos.set(car.pos.x, car.z + ABOVE_CAR + extraY, -car.pos.y);
      testPos.project(camera);

      let overlaps = false;
      for (const p of placed) {
        if (Math.abs(testPos.x - p.ndcX) < boxW_ndc * 1.05 && Math.abs(testPos.y - p.ndcY) < boxH_ndc * 1.05) {
          overlaps = true;
          break;
        }
      }

      if (!overlaps || step === 11) {
        placed.push({ ndcX: testPos.x, ndcY: testPos.y });
        sprite.position.set(car.pos.x, car.z + ABOVE_CAR + extraY, -car.pos.y);
        const screenX = (testPos.x + 1) * 0.5 * viewportWidth;
        const screenY = (1 - testPos.y) * 0.5 * viewportHeight;
        handle.boxes[idx] = {
          x: screenX - boxW_px / 2,
          y: screenY - boxH_px / 2,
          width: boxW_px,
          height: boxH_px,
        };
        break;
      }
      extraY += 1.45;
    }
  }
}
