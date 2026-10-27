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
  const oilSheenMaterials: THREE.MeshStandardMaterial[] = [];

  for (const h of hazards) {
    if (h.kind === 'slime') {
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
      // Viscous black oil slick puddle with dark iridescent petrol sheen
      const oilGroup = new THREE.Group();

      // Deep petroleum black base puddle
      const geom = new THREE.CircleGeometry(h.radius, 24);
      const baseMat = new THREE.MeshStandardMaterial({
        color: 0x090912,
        roughness: 0.05,
        metalness: 0.94,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      const baseMesh = new THREE.Mesh(geom, baseMat);
      baseMesh.rotation.x = -Math.PI / 2;
      oilGroup.add(baseMesh);

      // Iridescent petrol sheen ring with subtle violet/cyan/magenta iridescence
      const sheenGeom = new THREE.RingGeometry(h.radius * 0.58, h.radius * 0.98, 24);
      const sheenMat = new THREE.MeshStandardMaterial({
        color: 0x2e1848,
        emissive: 0x180b2a,
        emissiveIntensity: 0.35,
        roughness: 0.08,
        metalness: 0.88,
        transparent: true,
        opacity: 0.8,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      });
      oilSheenMaterials.push(sheenMat);
      const sheenMesh = new THREE.Mesh(sheenGeom, sheenMat);
      sheenMesh.rotation.x = -Math.PI / 2;
      oilGroup.add(sheenMesh);

      // Two organic secondary spill lobes for realistic viscous fluid contour
      const lobe1 = new THREE.Mesh(new THREE.CircleGeometry(h.radius * 0.38, 14), baseMat);
      lobe1.rotation.x = -Math.PI / 2;
      lobe1.position.set(h.radius * 0.65, 0, h.radius * 0.28);
      oilGroup.add(lobe1);

      const lobe2 = new THREE.Mesh(new THREE.CircleGeometry(h.radius * 0.28, 12), baseMat);
      lobe2.rotation.x = -Math.PI / 2;
      lobe2.position.set(-h.radius * 0.6, 0, -h.radius * 0.32);
      oilGroup.add(lobe2);

      const tPos = toThree(h.pos.x, h.pos.y, h.z + 0.04);
      oilGroup.position.set(tPos.x, tPos.y, tPos.z);
      group.add(oilGroup);
    } else if (h.kind === 'snow') {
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
      mesh.rotation.z = (h.heading ?? 0) + Math.PI / 2;
      group.add(mesh);
    } else if (h.kind === 'turbo') {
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

      // Iridescent petrol sheen subtle shimmer
      const sheenPulse = 0.3 + 0.15 * Math.sin(time * 3);
      for (const mat of oilSheenMaterials) {
        mat.emissiveIntensity = sheenPulse;
      }
    },
  };
}
