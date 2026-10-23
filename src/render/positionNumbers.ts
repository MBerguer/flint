import * as THREE from 'three';
import { placeOf } from '../sim/race';
import type { CarState } from '../sim/car';

/**
 * Task T014: floating race position number above each car, one sprite per car over the isometric scene, following
 * the car like the placeholder body does (DESIGN.md D8: the number floats above the car's head).
 */
export interface PositionNumberHandle {
  sprites: THREE.Object3D[];
}

/** Height of the floating number above the plateau top of the car, in world units. */
const ABOVE_CAR = 2;
/** World size of the floating number sprite. */
const NUMBER_SCALE = 1.5;

function buildSprite(place: number): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.font = 'bold 52px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(String(place), 32, 32);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true }));
  sprite.scale.set(NUMBER_SCALE, NUMBER_SCALE, 1);
  return sprite;
}

/** Task T014: one floating position number per car, placed above each car's position on the centerline. */
export function buildPositionNumbers(cars: CarState[]): PositionNumberHandle {
  const sprites = cars.map((car, i) => {
    const sprite = buildSprite(placeOf(cars, i));
    sprite.position.set(car.pos.x, car.z + ABOVE_CAR, -car.pos.y);
    return sprite;
  });
  return { sprites };
}

/** Task T014: the floating numbers follow the cars every frame, above the body of each one. */
export function updatePositionNumbers(handle: PositionNumberHandle, cars: CarState[]): void {
  for (let i = 0; i < handle.sprites.length; i += 1) {
    const car = cars[i]!;
    const sprite = handle.sprites[i]!;
    sprite.position.set(car.pos.x, car.z + ABOVE_CAR, -car.pos.y);
  }
}
