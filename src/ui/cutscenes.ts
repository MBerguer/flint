// src/ui/cutscenes.ts - Animated 16-bit space travel, division promotion, season-end & ending cutscenes

import {
  PLANET_BOSSES,
  PLANET_RACES_COUNT,
  type ChampionshipState,
  type PlanetType,
} from '../sim/championship';
import { encodePassword } from '../sim/password';
import { createDriverPortraitEl, createNpcPortraitEl } from './artAssets';
import { ensureArcadeStyles } from './transitions';
import { mountSpaceTravelPlanet3D } from './livePreview3d';
import { playPromotionFanfare, playRocketLaunch, playUiClick } from '../audio/uiSfx';

export interface CutsceneHandle {
  element: HTMLElement;
  dispose(): void;
}

const PLANET_META: Record<PlanetType, { title: string; subtitle: string; primary: string; glow: string; ring: string }> = {
  chem6: { title: 'CHEM VI', subtitle: 'TOXIC REFINERY CIRCUIT', primary: '#4ade80', glow: '#16a34a', ring: '#86efac' },
  drakonis: { title: 'DRAKONIS', subtitle: 'ALIEN SLIME METROPOLIS', primary: '#c084fc', glow: '#7e22ce', ring: '#4ade80' },
  bogmire: { title: 'BOGMIRE', subtitle: 'SWAMP & MUD CANYONS', primary: '#a3e635', glow: '#4d7c0f', ring: '#fbbf24' },
  newMojave: { title: 'NEW MOJAVE', subtitle: 'SOLAR DESERT WASTELAND', primary: '#fb923c', glow: '#c2410c', ring: '#fde047' },
  nho: { title: 'N.H.O.', subtitle: 'GLACIAL ICE SECTOR', primary: '#38bdf8', glow: '#0284c7', ring: '#e0f2fe' },
  inferno: { title: 'INFERNO', subtitle: 'VOLCANIC CHAMPIONSHIP CORE', primary: '#ef4444', glow: '#991b1b', ring: '#facc15' },
};

function makeCard(width = '640px'): HTMLElement {
  ensureArcadeStyles();
  const box = document.createElement('div');
  box.className = 'rnr-screen-enter';
  box.style.cssText = `background:rgba(6,11,24,0.92);border:4px outset #3b82f6;border-radius:6px;box-shadow:inset 0 0 24px rgba(0,30,80,0.9),0 0 42px rgba(0,0,0,0.95);padding:18px;width:${width};max-width:96vw;max-height:90dvh;overflow-y:auto;-webkit-overflow-scrolling:touch;touch-action:pan-y;color:#fff;display:flex;flex-direction:column;gap:12px;text-align:center;box-sizing:border-box;font-family:'Press Start 2P',monospace;`;
  return box;
}

function makeActionBtn(label: string, onClick: () => void, bg = '#16a34a'): HTMLButtonElement {
  const btn = document.createElement('button');
  btn.innerText = label;
  btn.style.cssText = `background:${bg};border:3px outset #93c5fd;border-radius:4px;color:#fff;font-family:inherit;font-size:10px;min-height:42px;padding:12px 16px;cursor:pointer;text-transform:uppercase;letter-spacing:1px;touch-action:manipulation;`;
  btn.onclick = () => { playUiClick(); onClick(); };
  return btn;
}

/** Animated hyperspace starfield + Captain Braddock's Space Limo + destination planet reveal. */
export function renderTravelCutscene(champ: ChampionshipState, onArrive: () => void): CutsceneHandle {
  playRocketLaunch();
  const box = makeCard('640px');
  const meta = PLANET_META[champ.planet];
  const boss = PLANET_BOSSES[champ.planet];

  const header = document.createElement('div');
  header.innerText = `HYPERSPACE TRANSIT — DESTINATION: ${meta.title}`;
  header.style.cssText = 'font-size: 12px; color: #facc15; text-shadow: 0 0 10px rgba(250,204,21,0.7);';
  box.appendChild(header);

  const stageWrap = document.createElement('div');
  stageWrap.style.cssText = 'position: relative; width: 100%; height: 220px;';
  const canvas = document.createElement('canvas');
  canvas.width = 580;
  canvas.height = 220;
  canvas.style.cssText = 'width: 100%; height: 220px; border: 2px solid #38bdf8; border-radius: 4px; background: #02040a; image-rendering: pixelated;';
  stageWrap.appendChild(canvas);
  const disposePlanet3D = mountSpaceTravelPlanet3D(stageWrap, champ.planet);
  box.appendChild(stageWrap);

  const ctx = canvas.getContext('2d');
  const stars = Array.from({ length: 90 }, (_, i) => ({
    x: ((i * 73) % 580),
    y: ((i * 41) % 220),
    speed: 2 + (i % 5) * 1.8,
    size: i % 4 === 0 ? 2.5 : 1.5,
  }));

  let rafId = 0;
  let t = 0;
  const drawFrame = () => {
    rafId = requestAnimationFrame(drawFrame);
    t += 1 / 60;
    if (!ctx) return;

    ctx.fillStyle = '#030612';
    ctx.fillRect(0, 0, 580, 220);

    // Hyperspace warp streaks
    for (const s of stars) {
      s.x -= s.speed * 3.2;
      if (s.x < -30) {
        s.x = 590;
        s.y = (s.y + 37) % 220;
      }
      ctx.fillStyle = s.speed > 6 ? '#38bdf8' : '#e2e8f0';
      ctx.fillRect(s.x, s.y, s.speed * 4.5, s.size);
    }

    // Destination planet zooming in on the right
    const progress = Math.min(1, t / 3.2);
    const pr = 18 + progress * 46;
    const px = 465 - progress * 25;
    const py = 105;

    const grad = ctx.createRadialGradient(px - pr * 0.3, py - pr * 0.3, pr * 0.15, px, py, pr * 1.35);
    grad.addColorStop(0, meta.ring);
    grad.addColorStop(0.55, meta.primary);
    grad.addColorStop(0.82, meta.glow);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(px, py, pr * 1.35, 0, Math.PI * 2);
    ctx.fill();

    // Planet orbital ring
    ctx.strokeStyle = meta.ring;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(px, py, pr * 1.45, pr * 0.32, -0.22, 0, Math.PI * 2);
    ctx.stroke();

    // Captain Braddock's Space Limo streaking left-to-right
    const shipX = 95 + Math.sin(t * 2.4) * 18 + progress * 70;
    const shipY = 112 + Math.cos(t * 3.1) * 9;

    // Thruster flame
    const flameLen = 28 + Math.sin(t * 45) * 12;
    const fGrad = ctx.createLinearGradient(shipX - 36 - flameLen, shipY, shipX - 30, shipY);
    fGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
    fGrad.addColorStop(0.5, '#38bdf8');
    fGrad.addColorStop(1, '#fef08a');
    ctx.fillStyle = fGrad;
    ctx.beginPath();
    ctx.moveTo(shipX - 28, shipY - 7);
    ctx.lineTo(shipX - 32 - flameLen, shipY);
    ctx.lineTo(shipX - 28, shipY + 7);
    ctx.closePath();
    ctx.fill();

    // Space Limo hull
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.moveTo(shipX + 42, shipY + 2);
    ctx.lineTo(shipX + 8, shipY - 12);
    ctx.lineTo(shipX - 32, shipY - 10);
    ctx.lineTo(shipX - 26, shipY + 10);
    ctx.lineTo(shipX + 26, shipY + 10);
    ctx.closePath();
    ctx.fill();

    // Cockpit canopy + blue stripe
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(shipX - 24, shipY - 1, 56, 4);
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(shipX + 22, shipY - 3);
    ctx.lineTo(shipX + 6, shipY - 10);
    ctx.lineTo(shipX - 4, shipY - 3);
    ctx.closePath();
    ctx.fill();

    // Telemetry text on canvas
    ctx.fillStyle = '#38bdf8';
    ctx.font = '10px "Press Start 2P", monospace';
    ctx.fillText(`WARP FACTOR 9 // ${meta.subtitle}`, 14, 24);
    ctx.fillStyle = '#facc15';
    ctx.fillText(`DIV ${champ.division} — ${PLANET_RACES_COUNT[champ.planet]} RACES`, 14, 206);
  };
  rafId = requestAnimationFrame(drawFrame);

  // Dossier row: Braddock radio + Local Boss warning
  const infoRow = document.createElement('div');
  infoRow.style.cssText = 'display: flex; justify-content: space-between; align-items: center; gap: 12px; background: #0f172a; border: 2px solid #1e293b; border-radius: 4px; padding: 10px; text-align: left;';
  infoRow.appendChild(createNpcPortraitEl('braddock', 64));

  const brief = document.createElement('div');
  brief.style.cssText = 'flex: 1; font-size: 8px; line-height: 1.6; color: #e2e8f0;';
  brief.innerHTML = `
    <div style="color:#facc15; margin-bottom:4px;">CAPT. BRADDOCK: "TOUCHING DOWN ON ${meta.title}!"</div>
    <div>LOCAL BOSS: <span style="color:#f87171;">${boss.name.toUpperCase()}</span> (${boss.carModel.toUpperCase()})</div>
    <div style="color:#38bdf8; margin-top:4px;">NEW PASSWORD: ${encodePassword(champ)}</div>
  `;
  infoRow.appendChild(brief);
  box.appendChild(infoRow);

  const btn = makeActionBtn('ENTER NEW PLANET', onArrive, '#16a34a');
  btn.classList.add('rnr-btn-pulse');
  box.appendChild(btn);

  return {
    element: box,
    dispose() {
      cancelAnimationFrame(rafId);
      disposePlanet3D();
    },
  };
}

/** Animated Division B -> Division A promotion fanfare cutscene. */
export function renderPromotionCutscene(champ: ChampionshipState, onContinue: () => void): CutsceneHandle {
  playPromotionFanfare();
  const box = makeCard('580px');
  const meta = PLANET_META[champ.planet];

  const title = document.createElement('div');
  title.innerText = `PROMOTED TO DIVISION A!`;
  title.className = 'rnr-logo-title';
  title.style.cssText = 'font-size: 16px; color: #facc15;';
  box.appendChild(title);

  const sub = document.createElement('div');
  sub.innerText = `${meta.title} — ELITE BRACKET UNLOCKED`;
  sub.style.cssText = 'font-size: 9px; color: #38bdf8;';
  box.appendChild(sub);

  const row = document.createElement('div');
  row.style.cssText = 'display: flex; align-items: center; gap: 14px; background: #0f172a; border: 2px solid #facc15; border-radius: 4px; padding: 14px; text-align: left;';
  row.appendChild(createDriverPortraitEl(champ.driver.id, 84));

  const copy = document.createElement('div');
  copy.style.cssText = 'font-size: 8px; line-height: 1.7; color: #e2e8f0;';
  copy.innerHTML = `
    <div style="color:#4ade80;">"${champ.driver.name.toUpperCase()} DOMINATES DIVISION B!"</div>
    <div style="margin-top:6px;">Score reset to 0. Earn <span style="color:#facc15;">${champ.pointsNeeded} PTS</span> in Division A to warp off ${meta.title}!</div>
    <div style="color:#38bdf8; margin-top:6px;">NEW PASSWORD: ${encodePassword(champ)}</div>
  `;
  row.appendChild(copy);
  box.appendChild(row);

  const btn = makeActionBtn('ENTER DIVISION A HUB', onContinue, '#16a34a');
  btn.classList.add('rnr-btn-pulse');
  box.appendChild(btn);

  return { element: box, dispose() {} };
}

/** Authentic RESEARCH 1.5 season-end replay division notice (keeps money, car & upgrades). */
export function renderSeasonEndCutscene(champ: ChampionshipState, onContinue: () => void): CutsceneHandle {
  const box = makeCard('560px');

  const title = document.createElement('div');
  title.innerText = 'SEASON COMPLETE — REPLAY DIVISION';
  title.style.cssText = 'font-size: 13px; color: #fb923c;';
  box.appendChild(title);

  const row = document.createElement('div');
  row.style.cssText = 'display: flex; align-items: center; gap: 14px; background: #0f172a; border: 2px solid #475569; border-radius: 4px; padding: 14px; text-align: left;';
  row.appendChild(createNpcPortraitEl('braddock', 76));

  const txt = document.createElement('div');
  txt.style.cssText = 'font-size: 8px; line-height: 1.7; color: #e2e8f0;';
  txt.innerHTML = `
    <div style="color:#facc15;">CAPT. BRADDOCK: "Tough break, kid! You came up short on points this season."</div>
    <div style="margin-top:6px;">Your score resets to 0 for a fresh Division ${champ.division} run — but you KEEP your <span style="color:#4ade80;">$${champ.money.toLocaleString()}</span>, your car, and ALL upgrades!</div>
    <div style="color:#38bdf8; margin-top:6px;">PASSWORD: ${encodePassword(champ)}</div>
  `;
  row.appendChild(txt);
  box.appendChild(row);

  box.appendChild(makeActionBtn('RETRY DIVISION', onContinue, '#2563eb'));
  return { element: box, dispose() {} };
}

/** Full animated Championship Victory Ending & scrolling 16-bit credits cutscene. */
export function renderEndingCutscene(
  champ: ChampionshipState,
  onNewGame: () => void,
  onTitle: () => void,
): CutsceneHandle {
  playPromotionFanfare();
  const box = makeCard('660px');
  const isWarrior = champ.difficulty === 'warrior';
  const isVeteran = champ.difficulty === 'veteran';

  const headline = isWarrior
    ? 'INTERPLANETARY GRAND CHAMPION!'
    : isVeteran
      ? 'INDIANAPOLIS SUPER CUP CHAMPION!'
      : 'ROOKIE CIRCUIT COMPLETE!';

  const subline = isWarrior
    ? `YOU DEFEATED J.B. SLASH ON INFERNO — LEGEND OF THE GALAXY!`
    : isVeteran
      ? `YOU CONQUERED 5 PLANETS THROUGH N.H.O.! TRY WARRIOR FOR INFERNO!`
      : `BOGMIRE CLEARED! STEP UP TO VETERAN OR WARRIOR TO CLAIM THE CROWN!`;

  const h = document.createElement('div');
  h.innerText = headline;
  h.className = 'rnr-logo-title';
  h.style.cssText = 'font-size: 15px; color: #facc15;';
  box.appendChild(h);

  const sub = document.createElement('div');
  sub.innerText = subline;
  sub.style.cssText = 'font-size: 8px; color: #38bdf8; line-height: 1.5;';
  box.appendChild(sub);

  // Fireworks celebration canvas
  const canvas = document.createElement('canvas');
  canvas.width = 600;
  canvas.height = 170;
  canvas.style.cssText = 'width: 100%; height: 170px; border: 2px solid #facc15; border-radius: 4px; background: #030612;';
  box.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  const bursts = Array.from({ length: 6 }, (_, i) => ({
    cx: 80 + i * 90,
    cy: 45 + (i % 2) * 40,
    phase: i * 0.55,
    color: ['#facc15', '#ef4444', '#38bdf8', '#4ade80', '#f97316', '#c084fc'][i]!,
  }));

  let rafId = 0;
  let t = 0;
  const drawFireworks = () => {
    rafId = requestAnimationFrame(drawFireworks);
    t += 1 / 60;
    if (!ctx) return;

    ctx.fillStyle = 'rgba(3, 6, 18, 0.28)';
    ctx.fillRect(0, 0, 600, 170);

    for (const b of bursts) {
      const local = (t + b.phase) % 2.2;
      if (local < 1.5) {
        const radius = local * 42;
        const alpha = Math.max(0, 1 - local / 1.5);
        ctx.fillStyle = b.color;
        ctx.globalAlpha = alpha;
        for (let k = 0; k < 14; k++) {
          const ang = (k / 14) * Math.PI * 2 + local * 0.4;
          const x = b.cx + Math.cos(ang) * radius;
          const y = b.cy + Math.sin(ang) * radius + local * local * 10;
          ctx.fillRect(x - 2, y - 2, 4, 4);
        }
        ctx.globalAlpha = 1;
      }
    }

    // Center trophy & Larry banner
    ctx.fillStyle = '#facc15';
    ctx.font = '11px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`LARRY: "${champ.driver.name.toUpperCase()} IS THE CHAMPION!"`, 300, 154);
    ctx.textAlign = 'left';
  };
  rafId = requestAnimationFrame(drawFireworks);

  // Champion portrait + scrolling credits
  const heroRow = document.createElement('div');
  heroRow.style.cssText = 'display: flex; gap: 14px; align-items: center; background: #0f172a; border: 2px solid #334155; border-radius: 4px; padding: 12px;';
  heroRow.appendChild(createDriverPortraitEl(champ.driver.id, 88));

  const creditsViewport = document.createElement('div');
  creditsViewport.style.cssText = 'flex: 1; height: 92px; overflow: hidden; position: relative; background: #050a14; border: 1px solid #1e293b; border-radius: 4px; padding: 8px; text-align: center;';
  const creditsTrack = document.createElement('div');
  creditsTrack.className = 'rnr-credits-track';
  creditsTrack.style.cssText = 'font-size: 8px; line-height: 2; color: #cbd5e1;';
  creditsTrack.innerHTML = `
    <div style="color:#facc15;">ROCK N' ROLL RACING — FLINT RACER</div>
    <div>CHAMPION: ${champ.driver.name.toUpperCase()}</div>
    <div>MACHINE: ${champ.carModel.toUpperCase()}</div>
    <div>FINAL BANKROLL: $${champ.money.toLocaleString()}</div>
    <div style="color:#38bdf8; margin-top:8px;">— STARRING —</div>
    <div>LARRY "SUPERMOUTH" HUFFMAN</div>
    <div>FAST EDDIE'S MOTORS</div>
    <div>GORDO THE SAURION</div>
    <div>CAPTAIN FLOYD BRADDOCK</div>
    <div style="color:#4ade80; margin-top:8px;">THANK YOU FOR PLAYING!</div>
  `;
  creditsViewport.appendChild(creditsTrack);
  heroRow.appendChild(creditsViewport);
  box.appendChild(heroRow);

  const btns = document.createElement('div');
  btns.style.cssText = 'display: flex; gap: 10px;';
  const newBtn = makeActionBtn('NEW CHAMPIONSHIP', onNewGame, '#dc2626');
  newBtn.style.flex = '1';
  const titleBtn = makeActionBtn('TITLE SCREEN', onTitle, '#2563eb');
  titleBtn.style.flex = '1';
  btns.append(newBtn, titleBtn);
  box.appendChild(btns);

  return {
    element: box,
    dispose() {
      cancelAnimationFrame(rafId);
    },
  };
}
