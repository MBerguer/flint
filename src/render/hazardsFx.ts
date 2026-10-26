import * as THREE from 'three';
import type { SurfaceHazard } from '../sim/hazards';
import { toThree } from './coords';

export interface HazardsFxHandle {
  group: THREE.Group;
  update(time: number): void;
}

export function buildHazardsFx(hazards: SurfaceHazard[]): HazardsFxHandle {
  const group = new THREE.Group();
  group.name = 'hazards-fx';

  const turboMaterials: THREE.MeshBasicMaterial[] = [];

  for (const h of hazards) {
    if (h.kind === 'slime') {
      // Create organic green slime blob using circle geometry with slight distortion
      const geom = new THREE.CircleGeometry(h.radius, 16);
      const mat = new THREE.MeshStandardMaterial({
        color: 0x10b981,
        roughness: 0.1,
        metalness: 0.2,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      const mesh = new THREE.Mesh(geom, mat);
      const tPos = toThree(h.pos.x, h.pos.y, h.z + 0.04);
      mesh.position.set(tPos.x, tPos.y, tPos.z);
      mesh.rotation.x = -Math.PI / 2;
      group.add(mesh);
    } else if (h.kind === 'water') {
      // Translucent reflective water puddle
      const geom = new THREE.CircleGeometry(h.radius, 16);
      const mat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        roughness: 0.05,
        metalness: 0.8,
        transparent: true,
        opacity: 0.85,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      const mesh = new THREE.Mesh(geom, mat);
      const tPos = toThree(h.pos.x, h.pos.y, h.z + 0.04);
      mesh.position.set(tPos.x, tPos.y, tPos.z);
      mesh.rotation.x = -Math.PI / 2;
      group.add(mesh);
    } else if (h.kind === 'oil') {
      // Viscous black oil slick puddle with high shine
      const geom = new THREE.CircleGeometry(h.radius, 16);
      const mat = new THREE.MeshStandardMaterial({
        color: 0x111111,
        roughness: 0.1,
        metalness: 0.8,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      const mesh = new THREE.Mesh(geom, mat);
      const tPos = toThree(h.pos.x, h.pos.y, h.z + 0.04);
      mesh.position.set(tPos.x, tPos.y, tPos.z);
      mesh.rotation.x = -Math.PI / 2;
      group.add(mesh);
    } else if (h.kind === 'snow') {
      // Puffy white snow drift on road
      const geom = new THREE.DodecahedronGeometry(h.radius * 0.9, 1);
      const mat = new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        roughness: 0.95,
        metalness: 0.05,
      });
      const mesh = new THREE.Mesh(geom, mat);
      mesh.scale.set(1.1, 0.28, 1.1);
      const tPos = toThree(h.pos.x, h.pos.y, h.z + 0.12);
      mesh.position.set(tPos.x, tPos.y, tPos.z);
      group.add(mesh);
    } else if (h.kind === 'lava') {
      // Glowing bubbling molten lava pool
      const geom = new THREE.CircleGeometry(h.radius, 16);
      const mat = new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0xd97706,
        roughness: 0.2,
        metalness: 0.1,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      const mesh = new THREE.Mesh(geom, mat);
      const tPos = toThree(h.pos.x, h.pos.y, h.z + 0.04);
      mesh.position.set(tPos.x, tPos.y, tPos.z);
      mesh.rotation.x = -Math.PI / 2;
      group.add(mesh);
    } else if (h.kind === 'reverse_turbo') {
      // Reverse turbo chevron arrow pointing backwards (amber/yellow)
      const shape = new THREE.Shape();
      shape.moveTo(0, 1.8);
      shape.lineTo(1.2, -0.6);
      shape.lineTo(0.5, -0.4);
      shape.lineTo(0, -0.1);
      shape.lineTo(-0.5, -0.4);
      shape.lineTo(-1.2, -0.6);
      shape.closePath();

      const geom = new THREE.ShapeGeometry(shape);
      const mat = new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      });
      turboMaterials.push(mat);

      const mesh = new THREE.Mesh(geom, mat);
      const tPos = toThree(h.pos.x, h.pos.y, h.z + 0.05);
      mesh.position.set(tPos.x, tPos.y, tPos.z);
      mesh.rotation.x = -Math.PI / 2;
      mesh.rotation.z = (h.heading ?? 0) + Math.PI / 2; // Inverted direction
      group.add(mesh);
    } else if (h.kind === 'turbo') {
      // Create chevron arrow
      const shape = new THREE.Shape();
      shape.moveTo(0, 1.8);
      shape.lineTo(1.2, -0.6);
      shape.lineTo(0.5, -0.4);
      shape.lineTo(0, -0.1);
      shape.lineTo(-0.5, -0.4);
      shape.lineTo(-1.2, -0.6);
      shape.closePath();

      const geom = new THREE.ShapeGeometry(shape);
      const mat = new THREE.MeshBasicMaterial({
        color: 0xff2222,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      });
      turboMaterials.push(mat);

      const mesh = new THREE.Mesh(geom, mat);
      const tPos = toThree(h.pos.x, h.pos.y, h.z + 0.05);
      mesh.position.set(tPos.x, tPos.y, tPos.z);
      mesh.rotation.x = -Math.PI / 2;
      mesh.rotation.z = (h.heading ?? 0) - Math.PI / 2;
      group.add(mesh);
    }
  }

  return {
    group,
    update(time: number) {
      const pulse = 0.7 + 0.3 * Math.sin(time * 8);
      for (const mat of turboMaterials) {
        mat.color.setRGB(pulse, 0.1 * pulse, 0.1 * pulse);
      }
    },
  };
}
