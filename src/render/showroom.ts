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

  // Ground turntable stage
  const stage = new THREE.Mesh(
    new THREE.BoxGeometry(32, 1, 14),
    new THREE.MeshStandardMaterial({ color: 0x181c24, roughness: 0.4, metalness: 0.6 }),
  );
  stage.position.set(0, 0.5, 0);
  stage.receiveShadow = true;
  group.add(stage);

  // Decorative border trim
  const trim = new THREE.Mesh(
    new THREE.BoxGeometry(32.4, 0.2, 14.4),
    new THREE.MeshStandardMaterial({ color: 0x4a90e2, emissive: 0x1d4ed8, emissiveIntensity: 0.6 }),
  );
  trim.position.set(0, 1.05, 0);
  group.add(trim);

  const carBuilders = [buildDirtDevil, buildMarauder, buildAirBlade, buildBattleTrak, buildHavac];
  const cars: CarMeshHandle[] = [];
  const spacing = 5.8;
  const startX = -((carBuilders.length - 1) * spacing) / 2;

  carBuilders.forEach((builder, i) => {
    const car = builder(SHOWROOM_COLORS[i]!);
    const x = startX + i * spacing;
    car.group.position.set(x, 1.05, 0);
    // Slight angle so isometric camera captures both front and side silhouette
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
