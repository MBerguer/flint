// src/render/respawnClaw.ts - Fast Eddie's overhead mechanical crane ("The Claw") lowering respawned cars

import * as THREE from 'three';

const CLAW_STEEL = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.28 });
const CLAW_HAZARD = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.4, roughness: 0.45 });
const CLAW_BEAM = new THREE.MeshBasicMaterial({
  color: 0x38bdf8,
  transparent: true,
  opacity: 0.28,
  depthWrite: false,
  side: THREE.DoubleSide,
});

/** Builds a lightweight reusable 3D crane claw attached above a car, visible only during Fast Eddie respawn drops. */
export function createRespawnClaw(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'fast-eddie-claw';
  g.visible = false;

  // Vertical steel winch cable extending skyward
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 18, 6), CLAW_STEEL);
  cable.position.y = 11.4;
  g.add(cable);

  // Yellow-black industrial hoist block
  const hoist = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.55, 1.5), CLAW_HAZARD);
  hoist.position.y = 2.4;
  g.add(hoist);

  // Two opposing steel gripping prongs clasping the car roof
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.25, 0.32), CLAW_STEEL);
    arm.position.set(0, 1.75, side * 0.92);
    arm.rotation.x = side * 0.22;
    g.add(arm);
  }

  // Subtle cyan drop tractor-beam halo
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.95, 2.2, 12, 1, true), CLAW_BEAM);
  beam.position.y = 1.2;
  g.add(beam);

  return g;
}
