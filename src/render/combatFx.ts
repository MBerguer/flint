import * as THREE from 'three';
import type { CombatState } from '../sim/combat';
import { toThree } from './coords';
import { getFireSpriteTexture, getShockwaveSpriteTexture, getSmokeSpriteTexture } from './fxTextures';
import { getOilTexture } from './hazardTextures';

export interface CombatFxHandle {
  group: THREE.Group;
  update(combat: CombatState, dt: number): void;
}

export function buildCombatFx(): CombatFxHandle {
  const group = new THREE.Group();
  group.name = 'combat-fx';

  // Directional projectile geometries: VK Plasma Rifle, Rogue Missile (3D rocket), Sundog Beam (laser)
  const projCoreGeo = new THREE.CylinderGeometry(0.14, 0.14, 1.35, 8);
  projCoreGeo.rotateZ(Math.PI / 2);
  const projCoreMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const projAuraGeo = new THREE.CylinderGeometry(0.28, 0.22, 1.85, 8);
  projAuraGeo.rotateZ(Math.PI / 2);
  const projAuraMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending, depthWrite: false,
  });

  const missileBodyGeo = new THREE.CylinderGeometry(0.18, 0.21, 1.45, 10);
  missileBodyGeo.rotateZ(Math.PI / 2);
  const missileBodyMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.78, roughness: 0.22 });
  const missileBandGeo = new THREE.CylinderGeometry(0.215, 0.215, 0.28, 10);
  missileBandGeo.rotateZ(Math.PI / 2);
  const missileBandMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0x854d0e, roughness: 0.3 });
  const missileNoseGeo = new THREE.ConeGeometry(0.21, 0.6, 10);
  missileNoseGeo.rotateZ(-Math.PI / 2);
  const missileNoseMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x991b1b, roughness: 0.25 });
  const missileFinGeo = new THREE.BoxGeometry(0.45, 0.56, 0.06);
  const missileFlameGeo = new THREE.ConeGeometry(0.28, 1.1, 8);
  missileFlameGeo.rotateZ(Math.PI / 2);
  const missileFlameMat = new THREE.MeshBasicMaterial({ color: 0xff6b00, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false });
  const missileCoreFlameGeo = new THREE.ConeGeometry(0.14, 0.65, 8);
  missileCoreFlameGeo.rotateZ(Math.PI / 2);
  const missileCoreFlameMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });

  const beamCoreGeo = new THREE.CylinderGeometry(0.14, 0.14, 4.2, 8);
  beamCoreGeo.rotateZ(Math.PI / 2);
  const beamCoreMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const beamMidGeo = new THREE.CylinderGeometry(0.26, 0.26, 4.4, 8);
  beamMidGeo.rotateZ(Math.PI / 2);
  const beamMidMat = new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
  const beamAuraGeo = new THREE.CylinderGeometry(0.48, 0.48, 4.7, 8);
  beamAuraGeo.rotateZ(Math.PI / 2);
  const beamAuraMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.58, blending: THREE.AdditiveBlending, depthWrite: false });

  // BF's Slip Sauce jet-black oil puddle with crisp white specular glare (visible even on LOW, zero purple)
  const oilTex = getOilTexture();
  const oilPlaneGeo = new THREE.PlaneGeometry(5.0, 5.0);
  const oilPlaneMat = new THREE.MeshStandardMaterial({
    map: oilTex,
    emissiveMap: oilTex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.48,
    transparent: true,
    alphaTest: 0.04,
    roughness: 0.14,
    metalness: 0.32,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });

  // SNES-faithful electric-blue metallic Bear Claw / Scatter mines with silver antenna & spikes
  const mineBaseGeo = new THREE.CylinderGeometry(0.88, 0.96, 0.26, 16);
  const mineBaseMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, emissive: 0x1e3a8a, emissiveIntensity: 0.65, roughness: 0.25, metalness: 0.88 });
  const mineRimGeo = new THREE.CylinderGeometry(0.62, 0.74, 0.1, 16);
  const mineRimMat = new THREE.MeshStandardMaterial({ color: 0x60a5fa, emissive: 0x2563eb, emissiveIntensity: 0.45, roughness: 0.2, metalness: 0.8 });
  const spikeGeo = new THREE.ConeGeometry(0.15, 0.42, 5);
  const spikeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.2, metalness: 0.95 });
  const mineLightMat = new THREE.MeshStandardMaterial({
    color: 0xffffff, emissive: 0x38bdf8, emissiveIntensity: 1.8, roughness: 0.15,
  });

  // SNES-faithful pickups: twin gold bullion bars with red strap ($1,000) & green armored medkit crate
  const goldBarGeo = new THREE.BoxGeometry(0.56, 0.34, 1.45);
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xffd700, emissive: 0xb45309, emissiveIntensity: 0.45, metalness: 0.92, roughness: 0.16,
  });
  const strapGeo = new THREE.BoxGeometry(1.24, 0.38, 0.28);
  const strapMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0x7f1d1d, roughness: 0.35 });

  const crateGeo = new THREE.BoxGeometry(1.1, 0.82, 1.1);
  const crateMat = new THREE.MeshStandardMaterial({
    color: 0x16a34a, emissive: 0x14532d, emissiveIntensity: 0.45, roughness: 0.3, metalness: 0.35,
  });
  const crossHGeo = new THREE.BoxGeometry(0.72, 0.88, 0.22);
  const crossVGeo = new THREE.BoxGeometry(0.22, 0.88, 0.72);
  const crossMat = new THREE.MeshStandardMaterial({ color: 0xf0fdf4, emissive: 0x86efac, emissiveIntensity: 0.65, roughness: 0.2 });

  // Explosions: textured FBM fire/smoke sprites + textured additive heat-wave blast plane (no solid spheres/rings)
  const explosionWaveGeo = new THREE.PlaneGeometry(3.2, 3.2);
  const fireSpriteTex = getFireSpriteTexture();
  const smokeSpriteTex = getSmokeSpriteTexture();
  const waveSpriteTex = getShockwaveSpriteTexture();

  // Dynamic mesh pools
  const projMeshes: THREE.Group[] = [];
  const mineMeshes: THREE.Group[] = [];
  const pickupMeshes: THREE.Group[] = [];
  const explosionGroups: THREE.Group[] = [];

  let animTime = 0;
  const posScratch = new THREE.Vector3();

  function createMineMesh(): THREE.Group {
    const g = new THREE.Group();
    const minePart = new THREE.Group();
    minePart.name = 'minePart';
    const base = new THREE.Mesh(mineBaseGeo, mineBaseMat);
    base.position.y = 0.11;
    minePart.add(base);
    const rim = new THREE.Mesh(mineRimGeo, mineRimMat);
    rim.position.y = 0.23;
    minePart.add(rim);
    for (let k = 0; k < 6; k++) {
      const angle = (k / 6) * Math.PI * 2;
      const spike = new THREE.Mesh(spikeGeo, spikeMat);
      spike.position.set(Math.cos(angle) * 0.92, 0.11, Math.sin(angle) * 0.92);
      spike.rotation.z = -Math.PI / 2;
      spike.rotation.y = -angle;
      minePart.add(spike);
    }
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 8), mineLightMat);
    beacon.position.y = 0.32;
    minePart.add(beacon);
    g.add(minePart);

    const oilPart = new THREE.Mesh(oilPlaneGeo, oilPlaneMat);
    oilPart.name = 'oilPart';
    oilPart.rotation.x = -Math.PI / 2;
    oilPart.visible = false;
    g.add(oilPart);
    return g;
  }

  function createExplosionMesh(): THREE.Group {
    const g = new THREE.Group();
    const addSprite = (name: string, map: THREE.Texture | null, color: number, opacity: number, order: number, additive: boolean) => {
      const mat = new THREE.SpriteMaterial({
        map, color, transparent: true, opacity, depthWrite: false,
        blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      });
      const sp = new THREE.Sprite(mat);
      sp.name = name;
      sp.renderOrder = order;
      g.add(sp);
    };
    addSprite('core', fireSpriteTex, 0xfff3b0, 0.95, 8, true);
    addSprite('flame', fireSpriteTex, 0xff5a12, 0.9, 7, true);
    addSprite('smoke', smokeSpriteTex, 0x1c1d22, 0.82, 6, false);

    const ringMat = new THREE.MeshBasicMaterial({
      map: waveSpriteTex, color: 0xff9922, transparent: true, opacity: 0.85,
      blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false,
    });
    const ring = new THREE.Mesh(explosionWaveGeo, ringMat);
    ring.name = 'ring';
    ring.rotation.x = -Math.PI / 2;
    ring.renderOrder = 5;
    g.add(ring);
    return g;
  }

  // Pre-allocate pools to prevent allocation and shader recompilation spikes mid-race
  const MAX_PROJECTILES = 48;
  const MAX_MINES = 60;
  const MAX_PICKUPS = 16;
  const MAX_EXPLOSIONS = 16;

  for (let k = 0; k < MAX_PROJECTILES; k++) {
    const pg = new THREE.Group();
    const plasmaG = new THREE.Group();
    plasmaG.name = 'plasma';
    plasmaG.add(new THREE.Mesh(projCoreGeo, projCoreMat), new THREE.Mesh(projAuraGeo, projAuraMat));

    const missileG = new THREE.Group();
    missileG.name = 'missile';
    const mBody = new THREE.Mesh(missileBodyGeo, missileBodyMat);
    const mBand = new THREE.Mesh(missileBandGeo, missileBandMat);
    mBand.position.x = 0.25;
    const mNose = new THREE.Mesh(missileNoseGeo, missileNoseMat);
    mNose.position.x = 1.02;
    const mFinV = new THREE.Mesh(missileFinGeo, missileNoseMat);
    mFinV.position.x = -0.55;
    const mFinH = new THREE.Mesh(missileFinGeo, missileNoseMat);
    mFinH.position.x = -0.55;
    mFinH.rotation.x = Math.PI / 2;
    const mFlame = new THREE.Mesh(missileFlameGeo, missileFlameMat);
    mFlame.position.x = -1.2;
    const mCore = new THREE.Mesh(missileCoreFlameGeo, missileCoreFlameMat);
    mCore.position.x = -0.98;
    missileG.add(mBody, mBand, mNose, mFinV, mFinH, mFlame, mCore);
    missileG.visible = false;

    const beamG = new THREE.Group();
    beamG.name = 'beam';
    beamG.add(new THREE.Mesh(beamCoreGeo, beamCoreMat), new THREE.Mesh(beamMidGeo, beamMidMat), new THREE.Mesh(beamAuraGeo, beamAuraMat));
    beamG.visible = false;

    pg.add(plasmaG, missileG, beamG);
    pg.visible = false;
    group.add(pg);
    projMeshes.push(pg);
  }

  for (let k = 0; k < MAX_MINES; k++) {
    const g = createMineMesh();
    g.visible = false;
    group.add(g);
    mineMeshes.push(g);
  }

  for (let k = 0; k < MAX_PICKUPS; k++) {
    const isMoney = k % 2 === 0;
    const pg = new THREE.Group();
    if (isMoney) {
      const b1 = new THREE.Mesh(goldBarGeo, goldMat);
      b1.position.x = -0.32;
      const b2 = new THREE.Mesh(goldBarGeo, goldMat);
      b2.position.x = 0.32;
      const strap = new THREE.Mesh(strapGeo, strapMat);
      pg.add(b1, b2, strap);
    } else {
      pg.add(new THREE.Mesh(crateGeo, crateMat), new THREE.Mesh(crossHGeo, crossMat), new THREE.Mesh(crossVGeo, crossMat));
    }
    pg.visible = false;
    group.add(pg);
    pickupMeshes.push(pg);
  }

  for (let k = 0; k < MAX_EXPLOSIONS; k++) {
    const g = createExplosionMesh();
    g.visible = false;
    group.add(g);
    explosionGroups.push(g);
  }

  // Explosion point lights are kept continuously visible with intensity=0 so Three.js
  // light counts stay invariant across frames and renderer.compile() prepares shaders for them.
  const explosionLights: THREE.PointLight[] = [];
  for (let k = 0; k < MAX_EXPLOSIONS; k++) {
    const light = new THREE.PointLight(0xffaa44, 0, 24, 2);
    light.visible = true;
    group.add(light);
    explosionLights.push(light);
  }

  return {
    group,
    update(combat: CombatState, dt: number) {
      animTime += dt;

      // 1. Projectiles (plasma / missile / Sundog beam, fixed pool)
      const numProj = Math.min(combat.projectiles.length, projMeshes.length);
      const projOffset = Math.max(0, combat.projectiles.length - numProj);
      for (let i = 0; i < projMeshes.length; i++) {
        const m = projMeshes[i]!;
        if (i < numProj) {
          const p = combat.projectiles[projOffset + i]!;
          m.visible = true;
          const kind = p.kind ?? 'plasma';
          const pl = m.getObjectByName('plasma');
          const mi = m.getObjectByName('missile');
          const bm = m.getObjectByName('beam');
          if (pl) pl.visible = kind === 'plasma';
          if (mi) mi.visible = kind === 'missile';
          if (bm) bm.visible = kind === 'beam';
          m.position.copy(toThree(p.pos.x, p.pos.y, p.z, posScratch));
          m.rotation.y = Math.atan2(p.vel.y, p.vel.x);
        } else {
          m.visible = false;
        }
      }

      // 2. Mines & Slip Sauce oil slicks (fixed pool)
      const strobe = 1.0 + 1.2 * Math.sin(animTime * 14);
      mineLightMat.emissiveIntensity = Math.max(0.6, strobe);

      const numMines = Math.min(combat.mines.length, mineMeshes.length);
      const mineOffset = Math.max(0, combat.mines.length - numMines);
      for (let i = 0; i < mineMeshes.length; i++) {
        const g = mineMeshes[i]!;
        if (i < numMines) {
          const mine = combat.mines[mineOffset + i]!;
          g.visible = true;
          const isOil = mine.kind === 'oil';
          const minePart = g.getObjectByName('minePart');
          const oilPart = g.getObjectByName('oilPart');
          if (minePart) minePart.visible = !isOil;
          if (oilPart) oilPart.visible = isOil;
          const tPos = toThree(mine.pos.x, mine.pos.y, mine.z, posScratch);
          if (isOil) {
            g.position.set(tPos.x, tPos.y + 0.06, tPos.z);
            g.rotation.y = (mine.id * 1.37) % (Math.PI * 2);
            g.scale.setScalar(1);
          } else {
            g.position.set(tPos.x, tPos.y + 0.28 + Math.sin(animTime * 5 + i * 1.5) * 0.08, tPos.z);
            g.rotation.y += 1.8 * dt;
            g.scale.setScalar(mine.kind === 'scatter' ? 0.82 : 1.0);
          }
        } else {
          g.visible = false;
        }
      }

      // 3. Pickups (fixed pool)
      const numPickups = Math.min(combat.pickups.length, pickupMeshes.length);
      for (let i = 0; i < pickupMeshes.length; i++) {
        const m = pickupMeshes[i]!;
        const p = combat.pickups[i];
        if (p && p.active && i < numPickups) {
          m.visible = true;
          m.position.copy(toThree(p.pos.x, p.pos.y, p.z + Math.sin(animTime * 3 + i) * 0.2, posScratch));
          m.rotation.y += 2.0 * dt;
        } else {
          m.visible = false;
        }
      }

      // 4. Explosions (multi-part fireball core + horizontal shockwave, fixed pool & lights)
      const numExp = Math.min(combat.explosions.length, explosionGroups.length);
      const expOffset = Math.max(0, combat.explosions.length - numExp);
      for (let i = 0; i < explosionGroups.length; i++) {
        const g = explosionGroups[i]!;
        const light = explosionLights[i]!;
        if (i < numExp) {
          const exp = combat.explosions[expOffset + i]!;
          g.visible = true;
          const tPos = toThree(exp.pos.x, exp.pos.y, exp.z, posScratch);
          g.position.set(tPos.x, tPos.y + 0.8, tPos.z);
          light.position.set(tPos.x, tPos.y + 0.8, tPos.z);

          const core = g.getObjectByName('core') as THREE.Mesh;
          const flame = g.getObjectByName('flame') as THREE.Mesh;
          const smoke = g.getObjectByName('smoke') as THREE.Mesh;
          const ring = g.getObjectByName('ring') as THREE.Mesh;

          const progress = 1.0 - exp.time; // 0 (start) to 1 (end)

          if (core) {
            const coreScale = 0.7 + progress * 1.0;
            core.scale.setScalar(coreScale);
            const coreMat = core.material as THREE.MeshBasicMaterial;
            coreMat.opacity = Math.max(0, (1 - progress / 0.45) * 0.95);
          }

          if (flame) {
            const flameScale = 0.8 + progress * 1.2;
            flame.scale.setScalar(flameScale);
            flame.position.y = progress * 0.8;
            const flameMat = flame.material as THREE.MeshBasicMaterial;
            flameMat.opacity = Math.max(0, (1 - progress / 0.7) * 0.9);
          }

          if (smoke) {
            const smokeScale = 0.9 + progress * 1.4;
            smoke.scale.setScalar(smokeScale);
            smoke.position.y = progress * 1.8;
            const smokeMat = smoke.material as THREE.MeshBasicMaterial;
            const fadeIn = Math.min(1.0, progress * 4.0);
            smokeMat.opacity = fadeIn * Math.max(0, exp.time * 0.7);
          }

          if (ring) {
            const ringScale = 0.6 + progress * 2.2;
            ring.scale.setScalar(ringScale);
            const ringMat = ring.material as THREE.MeshBasicMaterial;
            ringMat.opacity = Math.max(0, exp.time * 0.65);
          }

          light.intensity = progress < 0.22 ? 8.0 * (1 - progress / 0.22) : 0;
        } else {
          g.visible = false;
          light.intensity = 0;
        }
      }
    },
  };
}
