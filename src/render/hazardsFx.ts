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
  const slimeMaterials: THREE.MeshStandardMaterial[] = [];
  const waterRipples: THREE.Mesh[] = [];
  const lavaMaterials: THREE.MeshStandardMaterial[] = [];

  for (const h of hazards) {
    if (h.kind === 'slime') {
      // Radioactive Drakonis green acid/slime pool with organic lobes and bubbling core
      const slimeGroup = new THREE.Group();
      const mat = new THREE.MeshStandardMaterial({
        color: 0x22c55e,
        emissive: 0x15803d,
        emissiveIntensity: 0.75,
        roughness: 0.12,
        metalness: 0.15,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      slimeMaterials.push(mat);
      const base = new THREE.Mesh(new THREE.CircleGeometry(h.radius, 20), mat);
      base.rotation.x = -Math.PI / 2;
      slimeGroup.add(base);
      const rim = new THREE.Mesh(
        new THREE.RingGeometry(h.radius * 0.72, h.radius * 1.04, 20),
        new THREE.MeshBasicMaterial({ color: 0x86efac, transparent: true, opacity: 0.55, polygonOffset: true, polygonOffsetFactor: -2 }),
      );
      rim.rotation.x = -Math.PI / 2;
      slimeGroup.add(rim);
      for (const [ox, oz, rad] of [[0.62, 0.28, 0.42], [-0.58, -0.34, 0.34]] as const) {
        const lobe = new THREE.Mesh(new THREE.CircleGeometry(h.radius * rad, 14), mat);
        lobe.rotation.x = -Math.PI / 2;
        lobe.position.set(h.radius * ox, 0, h.radius * oz);
        slimeGroup.add(lobe);
      }
      const tPos = toThree(h.pos.x, h.pos.y, h.z + 0.06);
      slimeGroup.position.set(tPos.x, tPos.y, tPos.z);
      group.add(slimeGroup);
    } else if (h.kind === 'water') {
      // Bogmire swamp water puddle with glossy sheen & animated ripple ring
      const waterGroup = new THREE.Group();
      const mat = new THREE.MeshStandardMaterial({
        color: 0x0ea5e9,
        emissive: 0x0369a1,
        emissiveIntensity: 0.35,
        roughness: 0.06,
        metalness: 0.75,
        transparent: true,
        opacity: 0.88,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      const base = new THREE.Mesh(new THREE.CircleGeometry(h.radius, 20), mat);
      base.rotation.x = -Math.PI / 2;
      waterGroup.add(base);
      const lobe = new THREE.Mesh(new THREE.CircleGeometry(h.radius * 0.46, 14), mat);
      lobe.rotation.x = -Math.PI / 2;
      lobe.position.set(h.radius * 0.6, 0, -h.radius * 0.3);
      waterGroup.add(lobe);
      const ripple = new THREE.Mesh(
        new THREE.RingGeometry(h.radius * 0.45, h.radius * 0.6, 20),
        new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.65, polygonOffset: true, polygonOffsetFactor: -2 }),
      );
      ripple.rotation.x = -Math.PI / 2;
      waterGroup.add(ripple);
      waterRipples.push(ripple);
      const tPos = toThree(h.pos.x, h.pos.y, h.z + 0.06);
      waterGroup.position.set(tPos.x, tPos.y, tPos.z);
      group.add(waterGroup);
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
      const lavaGroup = new THREE.Group();
      const mat = new THREE.MeshStandardMaterial({
        color: 0xf97316,
        emissive: 0xea580c,
        emissiveIntensity: 1.2,
        roughness: 0.2,
        metalness: 0.1,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      lavaMaterials.push(mat);
      const base = new THREE.Mesh(new THREE.CircleGeometry(h.radius, 20), mat);
      base.rotation.x = -Math.PI / 2;
      lavaGroup.add(base);
      const core = new THREE.Mesh(
        new THREE.CircleGeometry(h.radius * 0.58, 16),
        new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.72, polygonOffset: true, polygonOffsetFactor: -2 }),
      );
      core.rotation.x = -Math.PI / 2;
      lavaGroup.add(core);
      const tPos = toThree(h.pos.x, h.pos.y, h.z + 0.06);
      lavaGroup.position.set(tPos.x, tPos.y, tPos.z);
      group.add(lavaGroup);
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
      // Radioactive slime & molten lava pulse
      const slimePulse = 0.65 + 0.35 * Math.sin(time * 4.5);
      for (const mat of slimeMaterials) mat.emissiveIntensity = slimePulse;
      const lavaPulse = 1.0 + 0.55 * Math.sin(time * 6.0);
      for (const mat of lavaMaterials) mat.emissiveIntensity = lavaPulse;
      // Expanding water ripple ring
      for (let i = 0; i < waterRipples.length; i++) {
        const phase = (time * 0.9 + i * 0.37) % 1;
        waterRipples[i]!.scale.setScalar(0.6 + phase * 0.85);
      }
    },
  };
}
