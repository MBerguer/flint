import * as THREE from 'three';
import '@fontsource/press-start-2p/400.css';
import { placeOf } from '../sim/race';
import type { CarState } from '../sim/car';

/**
 * The race position over each car, like the original's pink "2ND" (docs/ART-TARGET.md "Cars"): pixel font with a
 * dark outline, floating above the roof, and updated every frame as places change.
 */
export interface PositionNumberHandle {
  sprites: THREE.Sprite[];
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
  return { sprites };
}

export function updatePositionNumbers(handle: PositionNumberHandle, cars: CarState[]): void {
  // repaint once the pixel font has loaded, so the first frames do not keep the fallback font
  if (fontReady && !texturesUseFont) {
    textures = ORDINALS.map(labelTexture);
    texturesUseFont = true;
  }
  for (let i = 0; i < handle.sprites.length; i += 1) {
    const car = cars[i]!;
    const sprite = handle.sprites[i]!;
    sprite.position.set(car.pos.x, car.z + ABOVE_CAR, -car.pos.y);
    const tex = textures[Math.min(3, Math.max(0, placeOf(cars, i) - 1))]!;
    if (sprite.material.map !== tex) {
      sprite.material.map = tex;
      sprite.material.needsUpdate = true;
    }
  }
}
