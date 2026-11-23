import * as THREE from 'three';
import { toThree } from './coords';

const MAX_SKIDS = 280;

export interface SkidMarksHandle {
  mesh: THREE.InstancedMesh;
  emit(x: number, y: number, z: number, heading: number): void;
}

const _pos = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3(1, 1, 1);
const _euler = new THREE.Euler(0, 0, 0, 'YXZ');
const _mat = new THREE.Matrix4();

/**
 * Zero-GC ring-buffered InstancedMesh pool for dark rubber tire skid marks
 * laid onto the road surface during hard drifts and landings.
 */
export function createSkidMarks(): SkidMarksHandle {
  const geo = new THREE.PlaneGeometry(0.95, 0.36);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    color: 0x050507,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });

  const mesh = new THREE.InstancedMesh(geo, mat, MAX_SKIDS);
  mesh.name = 'skid-marks';
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;

  // Park all instances hidden below ground at boot so shader compiles upfront
  _mat.makeScale(0, 0, 0);
  for (let i = 0; i < MAX_SKIDS; i++) {
    mesh.setMatrixAt(i, _mat);
  }
  mesh.instanceMatrix.needsUpdate = true;

  let cursor = 0;
  return {
    mesh,
    emit(x: number, y: number, z: number, heading: number) {
      const cosH = Math.cos(heading);
      const sinH = Math.sin(heading);
      const rightX = -sinH;
      const rightY = cosH;

      // Lay left & right rear tire tracks
      for (const side of [-0.95, 0.95]) {
        const sx = x - cosH * 0.9 + rightX * side;
        const sy = y - sinH * 0.9 + rightY * side;
        toThree(sx, sy, z + 0.05, _pos);
        _euler.set(0, heading, 0);
        _quat.setFromEuler(_euler);
        _mat.compose(_pos, _quat, _scale);
        mesh.setMatrixAt(cursor, _mat);
        cursor = (cursor + 1) % MAX_SKIDS;
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
