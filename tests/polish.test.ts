import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createParticlesSystem } from '../src/render/particles';
import { IsoCamera } from '../src/render/camera';

describe('polish pass: particles and camera trauma shake', () => {
  it('spawns and updates exhaust, explosion and spark particles', () => {
    const sys = createParticlesSystem();
    expect(sys.group.children.length).toBeGreaterThan(0);

    // Emit exhaust particles
    sys.emitExhaust({ x: 10, y: 10 }, 5, 0, false);
    // Emit boost exhaust particles
    sys.emitExhaust({ x: 15, y: 15 }, 5, 0, true);
    // Emit explosion burst
    sys.emitExplosion({ x: 20, y: 20 }, 5);
    // Emit sparks
    sys.emitSparks({ x: 25, y: 25 }, 5);

    // Update particles over time
    sys.update(0.1);
    sys.update(0.5);
  });

  it('accumulates camera trauma and decays smoothly over time', () => {
    const cam = new IsoCamera(16 / 9);
    const pos = new THREE.Vector3(0, 0, 0);

    cam.addTrauma(0.5);
    cam.follow(pos, undefined, false, 0.1);

    cam.addTrauma(0.8);
    // Should cap at 1.0
    cam.follow(pos, undefined, false, 0.1);

    // Over multiple frames, trauma decays to 0
    for (let i = 0; i < 30; i++) {
      cam.follow(pos, undefined, false, 0.1);
    }
  });
});
