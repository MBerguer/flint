import * as THREE from 'three';
import { buildDirtDevil, buildMarauder, buildAirBlade, buildBattleTrak, buildHavac } from './carModels';
import type { CarMeshHandle } from './carMesh';

export interface ShowroomHandle {
  group: THREE.Group;
  cars: CarMeshHandle[];
  update(dt: number): void;
}

/** Showroom colors to display the five cars with iconic vibrant paint colors. */
const SHOWROOM_COLORS = [
  0xff3b30, // Dirt Devil: Crimson red
  0x3072ff, // Marauder: Electric blue
  0xffcc00, // Air Blade: Solar yellow
  0x2e8b57, // Battle Trak: Sea green
  0x9b51e0, // Havac: Deep violet
];

/**
 * Creates a showroom display platform with all 5 cars lined up on rotating pedestals.
 * Accessible via `?showroom=1`.
 */
export function buildShowroom(): ShowroomHandle {
  const group = new THREE.Group();
  group.name = 'showroom';

  // Studio backdrop floor so showroom never shows muddy brown void
  const studioFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(180, 180),
    new THREE.MeshStandardMaterial({ color: 0x080c14, roughness: 0.85, metalness: 0.2 }),
  );
  studioFloor.rotation.x = -Math.PI / 2;
  studioFloor.position.y = -0.02;
  group.add(studioFloor);

  // Glossy obsidian studio stage for crisp WebGPU SSR vehicle reflections
  const stage = new THREE.Mesh(
    new THREE.BoxGeometry(32, 1.0, 14),
    new THREE.MeshStandardMaterial({ color: 0x101520, roughness: 0.14, metalness: 0.86, envMapIntensity: 1.4 }),
  );
  stage.position.set(0, 0.5, 0);
  stage.receiveShadow = true;
  group.add(stage);

  // Sleek glowing cyan neon trim tucked cleanly around the outer perimeter (never covering stage top!)
  const trim = new THREE.Mesh(
    new THREE.BoxGeometry(32.4, 0.14, 14.4),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 1.8, roughness: 0.2 }),
  );
  trim.position.set(0, 0.86, 0);
  group.add(trim);

  const carBuilders = [buildDirtDevil, buildMarauder, buildAirBlade, buildBattleTrak, buildHavac];
  const cars: CarMeshHandle[] = [];
  const spacing = 5.8;
  const startX = -((carBuilders.length - 1) * spacing) / 2;
  const padGeo = new THREE.CylinderGeometry(2.35, 2.55, 0.08, 28);
  const padMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.22, metalness: 0.9 });

  carBuilders.forEach((builder, i) => {
    const car = builder(SHOWROOM_COLORS[i]!);
    const x = startX + i * spacing;
    const pad = new THREE.Mesh(padGeo, padMat);
    pad.position.set(x, 1.02, 0);
    pad.receiveShadow = true;
    group.add(pad);
    car.group.position.set(x, 1.06, 0);
    car.group.rotation.y = -Math.PI / 6;
    group.add(car.group);
    cars.push(car);
  });

  return {
    group,
    cars,
    update(dt: number) {
      // Gentle turntable rotation or wheel spin
      for (const car of cars) {
        car.group.rotation.y += 0.5 * dt;
      }
    },
  };
}
