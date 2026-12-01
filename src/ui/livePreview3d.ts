// src/ui/livePreview3d.ts - Live rotating 3D vehicle preview (Shop) & 3D planet globe (Space Travel)

import * as THREE from 'three';
import type { ChampionshipState, PlanetType } from '../sim/championship';
import { createVehicleModel } from '../render/carModels';

const PLANET_COLORS: Record<PlanetType, { main: number; band: number; ring: number }> = {
  chem6: { main: 0x3a6e38, band: 0x9c781e, ring: 0x86efac },
  drakonis: { main: 0x4c1d95, band: 0x22c55e, ring: 0xc084fc },
  bogmire: { main: 0x164e63, band: 0x65a30d, ring: 0xfbbf24 },
  newMojave: { main: 0xc2410c, band: 0xfdba74, ring: 0xfde047 },
  nho: { main: 0x2563eb, band: 0xe0f2fe, ring: 0x7dd3fc },
  inferno: { main: 0x991b1b, band: 0xff6b00, ring: 0xfacc15 },
};

/** Mounts a compact live rotating 3D preview of the player's car inside Gordo's Shop, reflecting paint & upgrades. */
export function mountShopCarPreview3D(parent: HTMLElement, champ: ChampionshipState): void {
  const wrap = document.createElement('div');
  wrap.className = 'shop-preview-3d';
  wrap.style.cssText = `
    position: relative;
    width: 100%;
    height: 112px;
    background: radial-gradient(circle at center, #121c30 0%, #050912 100%);
    border: 2px solid #334155;
    border-radius: 4px;
    overflow: hidden;
    margin-bottom: 6px;
  `;

  const canvas = document.createElement('canvas');
  canvas.width = 480;
  canvas.height = 112;
  canvas.style.cssText = 'width: 100%; height: 100%; display: block;';
  wrap.appendChild(canvas);

  const badge = document.createElement('div');
  const totalUpgrades = champ.upgrades.engine + champ.upgrades.armor + champ.upgrades.tires + (champ.upgrades.shocks ?? 0);
  badge.innerText = `LIVE BAY — ${champ.carModel.toUpperCase()} | UPGRADES: LV ${totalUpgrades}`;
  badge.style.cssText = 'position:absolute;top:4px;left:8px;font-size:7px;color:#38bdf8;pointer-events:none;text-shadow:0 1px 2px #000;';
  wrap.appendChild(badge);
  parent.appendChild(wrap);

  let gl: THREE.WebGLRenderer | null = null;
  if (typeof navigator !== 'undefined' && navigator.webdriver && !window.location.search.includes('webgpu=1')) return;
  try {
    gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    gl.setSize(480, 112, false);
    gl.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  } catch {
    return;
  }

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 480 / 112, 0.1, 100);
  camera.position.set(5.4, 2.7, 5.4);
  camera.lookAt(0, 0.9, 0);

  scene.add(new THREE.AmbientLight(0xdbeafe, 1.3));
  const key = new THREE.DirectionalLight(0xfffbeb, 2.6);
  key.position.set(5, 8, 5);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x38bdf8, 1.5);
  rim.position.set(-5, 3, -5);
  scene.add(rim);

  const pad = new THREE.Mesh(
    new THREE.CylinderGeometry(2.3, 2.5, 0.14, 24),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.25, metalness: 0.85 }),
  );
  pad.position.y = -0.07;
  scene.add(pad);

  // Upgrade aura ring intensifies with installed upgrades
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(2.35, 0.06, 8, 32),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: totalUpgrades > 0 ? 0x22c55e : 0x0284c7,
      emissiveIntensity: 1.0 + totalUpgrades * 0.25,
    }),
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.02;
  scene.add(ring);

  const handle = createVehicleModel(champ.carModel, champ.carColor || 0xff3b30);
  scene.add(handle.group);

  let rafId = 0;
  const tick = () => {
    if (!canvas.isConnected) {
      cancelAnimationFrame(rafId);
      gl?.dispose();
      return;
    }
    handle.group.rotation.y += 0.018;
    gl?.render(scene, camera);
    rafId = requestAnimationFrame(tick);
  };
  tick();
}

/** Mounts a live rotating 3D planet globe with orbital ring inside Space Travel cutscene. */
export function mountSpaceTravelPlanet3D(parent: HTMLElement, planet: PlanetType): () => void {
  const wrap = document.createElement('div');
  wrap.style.cssText = 'position:absolute;top:14px;right:18px;width:150px;height:150px;pointer-events:none;';
  const canvas = document.createElement('canvas');
  canvas.width = 150;
  canvas.height = 150;
  canvas.style.cssText = 'width:100%;height:100%;display:block;';
  wrap.appendChild(canvas);
  parent.appendChild(wrap);

  let gl: THREE.WebGLRenderer | null = null;
  if (typeof navigator !== 'undefined' && navigator.webdriver && !window.location.search.includes('webgpu=1')) {
    return () => {};
  }
  try {
    gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    gl.setSize(150, 150, false);
  } catch {
    return () => {};
  }

  const spec = PLANET_COLORS[planet] ?? PLANET_COLORS.chem6;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 50);
  camera.position.set(0, 1.1, 4.4);
  camera.lookAt(0, 0, 0);

  scene.add(new THREE.AmbientLight(0x94a3b8, 0.9));
  const sun = new THREE.DirectionalLight(0xfffbeb, 2.8);
  sun.position.set(4, 3, 4);
  scene.add(sun);

  const globe = new THREE.Mesh(
    new THREE.SphereGeometry(1.15, 24, 18),
    new THREE.MeshStandardMaterial({ color: spec.main, emissive: spec.band, emissiveIntensity: 0.22, roughness: 0.55, metalness: 0.15 }),
  );
  scene.add(globe);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(1.45, 1.82, 32),
    new THREE.MeshBasicMaterial({ color: spec.ring, transparent: true, opacity: 0.55, side: THREE.DoubleSide }),
  );
  ring.rotation.x = Math.PI * 0.42;
  ring.rotation.y = 0.25;
  scene.add(ring);

  let rafId = 0;
  const tick = () => {
    if (!canvas.isConnected) {
      cancelAnimationFrame(rafId);
      gl?.dispose();
      return;
    }
    globe.rotation.y += 0.016;
    ring.rotation.z += 0.005;
    gl?.render(scene, camera);
    rafId = requestAnimationFrame(tick);
  };
  tick();

  return () => {
    cancelAnimationFrame(rafId);
    gl?.dispose();
  };
}
