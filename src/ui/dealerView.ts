import * as THREE from 'three';
import { CAR_CATALOG, STARTING_ARMAMENT_CHARGES } from '../sim/catalog';
import type { ChampionshipState } from '../sim/championship';
import { createNpcPortraitEl } from './artAssets';
import { buildDirtDevil, buildMarauder, buildAirBlade, buildBattleTrak, buildHavac } from '../render/carModels';
import type { CarMeshHandle } from '../render/carMesh';
import { ensureArcadeStyles } from './transitions';

export const PAINT_COLORS = [
  { name: 'CRIMSON RED', hex: 0xff3b30, css: '#ef4444' },
  { name: 'ELECTRIC BLUE', hex: 0x3072ff, css: '#3b82f6' },
  { name: 'SOLAR YELLOW', hex: 0xffcc00, css: '#eab308' },
  { name: 'EMERALD GREEN', hex: 0x22c55e, css: '#22c55e' },
  { name: 'DEEP VIOLET', hex: 0x9b51e0, css: '#a855f7' },
];

export interface DealerViewHandle {
  element: HTMLElement;
  dispose(): void;
}

export function renderDealerView(
  champ: ChampionshipState,
  onPurchase: (carId: string, colorHex: number) => void,
  onRepaint?: (colorHex: number) => void,
  onReturn?: () => void,
): DealerViewHandle {
  ensureArcadeStyles();
  const container = document.createElement('div');
  container.className = 'rnr-screen-enter';
  container.style.cssText = `
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
    width: 600px;
    max-width: 95vw;
    max-height: 90dvh;
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
    touch-action: pan-y;
    background: rgba(8, 14, 28, 0.86);
    backdrop-filter: blur(3px);
    border: 3px solid #3b82f6;
    box-shadow: 0 0 28px rgba(59, 130, 246, 0.45), 0 0 40px rgba(0, 0, 0, 0.85);
    border-radius: 6px;
    padding: 16px;
    box-sizing: border-box;
    color: #fff;
    font-family: 'Press Start 2P', monospace;
  `;

  // Header Title
  const title = document.createElement('div');
  title.innerText = "FAST EDDIE'S MOTORS";
  title.style.cssText = 'font-size: 14px; font-weight: bold; color: #facc15; letter-spacing: 1px;';
  container.appendChild(title);

  // Fast Eddie NPC dialogue card
  const npcCard = document.createElement('div');
  npcCard.style.cssText = `
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    background: #0f172a;
    border: 2px solid #1e293b;
    padding: 8px 12px;
    border-radius: 4px;
    box-sizing: border-box;
  `;
  npcCard.appendChild(createNpcPortraitEl('eddie', 72));

  const quote = document.createElement('div');
  quote.style.cssText = 'font-size: 9px; color: #fef08a; line-height: 1.5; text-align: left;';
  quote.innerText = '"Welcome to Fast Eddie\'s! Step up to THE CLAW and behold the finest wheels in the quadrant!"';
  npcCard.appendChild(quote);
  container.appendChild(npcCard);

  // Turntable Canvas 3D scene ("The Claw")
  const stageBox = document.createElement('div');
  stageBox.style.cssText = `
    position: relative; width: 100%; height: 150px; min-height: 120px; flex-shrink: 0;
    background: radial-gradient(circle at center, #111a2e 0%, #060a14 100%);
    border: 2px solid #334155; border-radius: 4px; overflow: hidden;
    display: flex; justify-content: center; align-items: center;
  `;

  const canvas3D = document.createElement('canvas');
  canvas3D.width = 560;
  canvas3D.height = 180;
  canvas3D.style.cssText = 'width: 100%; height: 100%; display: block;';
  stageBox.appendChild(canvas3D);

  // Overhead "THE CLAW" banner
  const clawLabel = document.createElement('div');
  clawLabel.innerText = '◄ THE CLAW: TURNTABLE SHOWROOM ►';
  clawLabel.style.cssText = `
    position: absolute;
    top: 6px;
    left: 0;
    right: 0;
    font-size: 8px;
    color: #38bdf8;
    text-align: center;
    letter-spacing: 1px;
    pointer-events: none;
    text-shadow: 0 0 6px rgba(56, 189, 248, 0.8);
  `;
  stageBox.appendChild(clawLabel);
  container.appendChild(stageBox);

  // State
  let currentCarIdx = Math.max(0, CAR_CATALOG.findIndex((c) => c.id === champ.carModel));
  let currentColorIdx = Math.max(0, PAINT_COLORS.findIndex((p) => p.hex === champ.carColor));
  let animId: number | null = null;
  let carMesh: CarMeshHandle | null = null;
  let renderer3D: THREE.WebGLRenderer | null = null;
  let scene3D: THREE.Scene | null = null;
  let turntableGroup: THREE.Group | null = null;
  let clawGroup: THREE.Group | null = null;
  let clawDropAnim = 1.0;

  // Initialize Three.js scene safely
  try {
    renderer3D = new THREE.WebGLRenderer({ canvas: canvas3D, antialias: true, alpha: true });
    renderer3D.setSize(560, 180, false);
    renderer3D.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));

    scene3D = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 560 / 180, 0.1, 100);
    camera.position.set(0, 3.8, 6.2);
    camera.lookAt(0, 0.5, 0);

    const ambLight = new THREE.AmbientLight(0xffffff, 0.85);
    scene3D.add(ambLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 1.2);
    dirLight.position.set(5, 10, 7);
    scene3D.add(dirLight);

    const cyanSpot = new THREE.PointLight(0x00f0ff, 1.5, 15);
    cyanSpot.position.set(0, 4, 0);
    scene3D.add(cyanSpot);

    turntableGroup = new THREE.Group();
    scene3D.add(turntableGroup);

    // Overhead mechanical "THE CLAW" crane arm that lowers when switching cars
    clawGroup = new THREE.Group();
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.85, roughness: 0.25 });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 2.2, 8), metalMat);
    shaft.position.y = 3.2;
    clawGroup.add(shaft);
    for (let i = 0; i < 3; i++) {
      const ang = (i / 3) * Math.PI * 2;
      const prong = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.9, 0.16), metalMat);
      prong.position.set(Math.cos(ang) * 0.55, 2.1, Math.sin(ang) * 0.55);
      prong.rotation.z = -Math.cos(ang) * 0.35;
      prong.rotation.x = Math.sin(ang) * 0.35;
      clawGroup.add(prong);
    }
    scene3D.add(clawGroup);

    // Rotating platform
    const platform = new THREE.Mesh(
      new THREE.CylinderGeometry(2.4, 2.6, 0.3, 32),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.3 }),
    );
    platform.position.y = -0.15;
    turntableGroup.add(platform);

    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(2.45, 0.05, 12, 32),
      new THREE.MeshBasicMaterial({ color: 0x00f0ff }),
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.01;
    turntableGroup.add(rim);

    const clock = new THREE.Clock();
    const animate = () => {
      animId = requestAnimationFrame(animate);
      const dt = clock.getDelta();
      if (turntableGroup) {
        turntableGroup.rotation.y += 0.8 * dt;
      }
      if (clawGroup) {
        clawDropAnim = Math.max(0, clawDropAnim - dt * 2.4);
        clawGroup.position.y = 1.6 - Math.sin(clawDropAnim * Math.PI) * 1.1;
      }
      if (renderer3D && scene3D) {
        renderer3D.render(scene3D, camera);
      }
    };
    animId = requestAnimationFrame(animate);
  } catch {
    // Graceful fallback for non-WebGL environments
  }

  function updateCarModel() {
    const item = CAR_CATALOG[currentCarIdx]!;
    const color = PAINT_COLORS[currentColorIdx]!;
    clawDropAnim = 1.0;

    if (turntableGroup) {
      if (carMesh) {
        turntableGroup.remove(carMesh.group);
      }
      const builders = {
        dirtDevil: buildDirtDevil,
        marauder: buildMarauder,
        airBlade: buildAirBlade,
        battleTrak: buildBattleTrak,
        havac: buildHavac,
      };
      const builder = builders[item.id as keyof typeof builders] ?? buildDirtDevil;
      carMesh = builder(color.hex);
      carMesh.group.position.set(0, 0.02, 0);
      turntableGroup.add(carMesh.group);
    }

    renderStats();
  }

  // Model Selector & Paint Swatches Row
  const controlsRow = document.createElement('div');
  controlsRow.style.cssText = 'display: flex; justify-content: space-between; align-items: center; width: 100%; gap: 8px;';

  const prevBtn = createBtn('◄ PREV CAR', () => {
    currentCarIdx = (currentCarIdx - 1 + CAR_CATALOG.length) % CAR_CATALOG.length;
    updateCarModel();
  });

  const swatches = document.createElement('div');
  swatches.style.cssText = 'display: flex; gap: 8px; align-items: center;';
  PAINT_COLORS.forEach((p, idx) => {
    const swatch = document.createElement('button');
    swatch.title = p.name;
    swatch.style.cssText = `
      width: 24px;
      height: 24px;
      border-radius: 50%;
      background: ${p.css};
      border: 2px solid ${idx === currentColorIdx ? '#ffffff' : '#475569'};
      cursor: pointer;
      outline: none;
      box-shadow: ${idx === currentColorIdx ? '0 0 8px ' + p.css : 'none'};
    `;
    swatch.onclick = () => {
      currentColorIdx = idx;
      swatches.querySelectorAll('button').forEach((b, bi) => {
        b.style.borderColor = bi === idx ? '#ffffff' : '#475569';
        b.style.boxShadow = bi === idx ? '0 0 8px ' + PAINT_COLORS[bi]!.css : 'none';
      });
      updateCarModel();
    };
    swatches.appendChild(swatch);
  });

  const nextBtn = createBtn('NEXT CAR ►', () => {
    currentCarIdx = (currentCarIdx + 1) % CAR_CATALOG.length;
    updateCarModel();
  });

  controlsRow.append(prevBtn, swatches, nextBtn);
  container.appendChild(controlsRow);

  // Stats Card
  const statsCard = document.createElement('div');
  statsCard.style.cssText = `
    width: 100%;
    background: #090e1a;
    border: 2px solid #1e293b;
    border-radius: 4px;
    padding: 12px;
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    gap: 8px;
    text-align: left;
    font-size: 10px;
  `;
  container.appendChild(statsCard);

  let purchaseBtn: HTMLButtonElement | null = null;

  function renderStats() {
    const item = CAR_CATALOG[currentCarIdx]!;
    const bar = (v: number) => '■'.repeat(v) + '□'.repeat(Math.max(0, 5 - v));
    const soldHere = item.soldOn.includes(champ.planet);
    const canAfford = champ.money >= item.price;
    const availability = soldHere
      ? `<span style="color:#4ade80;">IN STOCK ON ${champ.planet.toUpperCase()}</span>`
      : `<span style="color:#f87171;">NOT SOLD ON ${champ.planet.toUpperCase()}</span>`;

    statsCard.innerHTML = `
      <div style="display: flex; justify-content: space-between; align-items: center;">
        <span style="color: #f97316; font-size: 11px; font-weight: bold;">${item.name.toUpperCase()}</span>
        <span style="color: #4ade80; font-size: 11px; font-weight: bold;">$${item.price.toLocaleString()}</span>
      </div>
      <div style="display: flex; justify-content: space-between; font-size: 8px; color: #facc15;">
        <span>YOUR CASH: $${champ.money.toLocaleString()}</span>
        <span>${availability}</span>
      </div>
      <div style="color: #94a3b8; font-size: 9px; margin-top: 2px; display: grid; grid-template-columns: 1fr 1fr; gap: 6px;">
        <div>ARMOR: <span style="color: #38bdf8;">${bar(item.armorMax)}</span></div>
        <div>TOP SPEED: <span style="color: #facc15;">${bar(item.topSpeed)}</span></div>
        <div>ACCEL: <span style="color: #f43f5e;">${bar(item.accel)}</span></div>
        <div>HANDLING: <span style="color: #a855f7;">${bar(item.handling)}</span></div>
      </div>
      <div style="font-size: 8px; color: #64748b; margin-top: 2px; line-height: 1.4;">
        WEAPONS: <span style="color: #e2e8f0;">${item.forwardWeapon}</span> | <span style="color: #e2e8f0;">${item.dropWeapon}</span> | <span style="color: #e2e8f0;">${item.boost}</span>
      </div>
    `;

    if (purchaseBtn) {
      const enabled = soldHere && canAfford;
      purchaseBtn.disabled = !enabled;
      purchaseBtn.style.background = enabled ? '#dc2626' : '#475569';
      purchaseBtn.style.cursor = enabled ? 'pointer' : 'not-allowed';
      purchaseBtn.innerText = !soldHere
        ? 'NOT SOLD HERE'
        : !canAfford
          ? 'NEED MORE CASH'
          : 'PURCHASE VEHICLE';
    }
  }

  // Action Buttons: Repaint, Purchase, and Return (docs/RESEARCH.md line 411)
  const btnRow = document.createElement('div');
  btnRow.style.cssText = 'display: flex; gap: 8px; width: 100%;';

  const repaintBtn = createBtn('REPAINT CAR', () => {
    const color = PAINT_COLORS[currentColorIdx]!;
    champ.carColor = color.hex;
    onRepaint?.(color.hex);
    quote.innerText = `"Looking slick! Fast Eddie just repainted your ride in ${color.name}!"`;
  }, '#2563eb');
  repaintBtn.style.flex = '1';
  repaintBtn.style.padding = '11px';

  purchaseBtn = createBtn('PURCHASE VEHICLE', () => {
    const item = CAR_CATALOG[currentCarIdx]!;
    const color = PAINT_COLORS[currentColorIdx]!;
    if (!item.soldOn.includes(champ.planet) || champ.money < item.price) return;
    champ.money -= item.price;
    // docs/RESEARCH.md line 441: Buying a new car loses all upgrades and extra charges
    champ.upgrades = {
      armor: 0,
      engine: 0,
      tires: 0,
      shocks: 0,
      forward: STARTING_ARMAMENT_CHARGES,
      drop: STARTING_ARMAMENT_CHARGES,
      boost: STARTING_ARMAMENT_CHARGES,
    };
    onPurchase(item.id, color.hex);
  }, '#dc2626');
  purchaseBtn.style.flex = '1';
  purchaseBtn.style.padding = '11px';

  btnRow.append(repaintBtn, purchaseBtn);
  if (onReturn) {
    const backBtn = createBtn('RETURN TO HUB', onReturn, '#475569');
    backBtn.style.padding = '11px';
    btnRow.appendChild(backBtn);
  }
  container.appendChild(btnRow);

  updateCarModel();

  return {
    element: container,
    dispose() {
      if (animId !== null) cancelAnimationFrame(animId);
      if (renderer3D) renderer3D.dispose();
    },
  };
}

function createBtn(text: string, onClick: () => void, bg = '#1e3a8a'): HTMLButtonElement {
  const b = document.createElement('button');
  b.innerText = text;
  b.style.cssText = `background:${bg};color:#fff;border:2px solid #60a5fa;border-radius:4px;padding:8px 12px;font-family:inherit;font-size:9px;cursor:pointer;box-shadow:0 0 8px rgba(0,0,0,0.4);transition:filter 0.1s;`;
  b.onmouseenter = () => { b.style.filter = 'brightness(1.2)'; };
  b.onmouseleave = () => { b.style.filter = 'none'; };
  b.onclick = onClick;
  return b;
}
