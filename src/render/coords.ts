import * as THREE from 'three';

/**
 * The sim works in a ground plane (x, y) with height z. three.js is y-up, so sim (x, y, z) maps to three (x, z, -y).
 * With that mapping a sim heading in radians is exactly the object's rotation.y.
 */
export function toThree(x: number, y: number, z: number, out = new THREE.Vector3()): THREE.Vector3 {
  return out.set(x, z, -y);
}
