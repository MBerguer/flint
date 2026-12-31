// src/ui/cutscenes.ts - Animated 16-bit space travel, division promotion, season-end & ending cutscenes

import {
  PLANET_BOSSES,
  PLANET_ORDER,
  PLANET_RACES_COUNT,
  type ChampionshipState,
  type PlanetType,
} from '../sim/championship';
import { encodePassword } from '../sim/password';
import { createDriverPortraitEl, createNpcPortraitEl } from './artAssets';
import { ensureArcadeStyles } from './transitions';
import { getPreviousPlanet, PLANET_VISUALS, startSpaceTravelAnimation } from './spaceTravelAnim';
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
  box.style.cssText = `background:radial-gradient(circle at 20% 15%,rgba(115,20,20,0.95),rgba(48,8,10,0.96) 72%,rgba(26,4,6,0.98));border:4px ridge #9ca3af;border-radius:5px;box-shadow:inset 0 0 24px rgba(0,0,0,0.68),0 0 42px rgba(0,0,0,0.95);padding:18px;width:${width};max-width:96vw;max-height:90dvh;overflow-y:auto;-webkit-overflow-scrolling:touch;touch-action:pan-y;color:#fff;display:flex;flex-direction:column;gap:12px;text-align:center;box-sizing:border-box;font-family:'Press Start 2P',monospace;`;
  return box;
}

function makeActionBtn(label: string, onClick: () => void, bg = '#16a34a'): HTMLButtonElement {
  const btn = document.createElement('button');
  btn.innerText = label;
  btn.style.cssText = `background:${bg};border:3px outset #93c5fd;border-radius:4px;color:#fff;font-family:inherit;font-size:10px;min-height:42px;padding:12px 16px;cursor:pointer;text-transform:uppercase;letter-spacing:1px;touch-action:manipulation;`;
  btn.onclick = () => { playUiClick(); onClick(); };
  return btn;
}

/** Authentic 4-act SNES-faithful space travel: Bay 2 Liftoff -> Departure -> Hyperspace Warp -> Arrival. */
export function renderTravelCutscene(champ: ChampionshipState, onArrive: () => void, originOverride?: PlanetType): CutsceneHandle {
  playRocketLaunch();
  const box = makeCard('680px');
  const originPlanet = originOverride ?? getPreviousPlanet(champ.planet);
  const meta = PLANET_VISUALS[champ.planet];
  const originMeta = PLANET_VISUALS[originPlanet];
  const boss = PLANET_BOSSES[champ.planet];

  const header = document.createElement('div');
  header.innerText = `INTERPLANETARY TRANSIT — ${originMeta.title} → ${meta.title}`;
  header.style.cssText = 'font-size: 12px; color: #facc15; text-shadow: 0 0 10px rgba(250,204,21,0.7);';
  box.appendChild(header);

  const stageWrap = document.createElement('div');
  stageWrap.style.cssText = 'position: relative; width: 100%; height: 260px;';
  const canvas = document.createElement('canvas');
  canvas.id = 'space-travel-canvas';
  canvas.width = 640;
  canvas.height = 260;
  canvas.style.cssText = 'width: 100%; height: 260px; border: 2px solid #38bdf8; border-radius: 4px; background: #02040a; display: block;';
  stageWrap.appendChild(canvas);
  box.appendChild(stageWrap);

  // Dossier row: Braddock radio + Local Boss warning
  const infoRow = document.createElement('div');
  infoRow.style.cssText = 'display: flex; justify-content: space-between; align-items: center; gap: 12px; background: #0f172a; border: 2px solid #1e293b; border-radius: 4px; padding: 10px; text-align: left;';
  infoRow.appendChild(createNpcPortraitEl('braddock', 64));

  const brief = document.createElement('div');
  brief.style.cssText = 'flex: 1; font-size: 8px; line-height: 1.6; color: #e2e8f0;';
  const quoteEl = document.createElement('div');
  quoteEl.style.cssText = 'color:#facc15; margin-bottom:4px;';
  quoteEl.textContent = 'CAPT. BRADDOCK: "SIT DOWN, STRAP IN, AND SHUT UP!"';
  const bossEl = document.createElement('div');
  bossEl.innerHTML = `LOCAL BOSS: <span style="color:#f87171;">${boss.name.toUpperCase()}</span> (${boss.carModel.toUpperCase()})`;
  const pwdEl = document.createElement('div');
  pwdEl.style.cssText = 'color:#38bdf8; margin-top:4px;';
  pwdEl.textContent = `NEW PASSWORD: ${encodePassword(champ)}`;
  brief.append(quoteEl, bossEl, pwdEl);
  infoRow.appendChild(brief);
  box.appendChild(infoRow);

  const disposeAnim = startSpaceTravelAnimation(canvas, {
    originPlanet,
    destPlanet: champ.planet,
    division: champ.division,
    raceCount: PLANET_RACES_COUNT[champ.planet],
    onActChange: (act) => {
      if (act === 1) quoteEl.textContent = 'CAPT. BRADDOCK: "SIT DOWN, STRAP IN, AND SHUT UP!"';
      else if (act === 2) quoteEl.textContent = `CAPT. BRADDOCK: "LEAVING ${originMeta.title} IN OUR DUST!"`;
      else if (act === 3) quoteEl.textContent = 'CAPT. BRADDOCK: "PUNCHING HYPERSPACE — HANG ON!"';
      else quoteEl.textContent = `CAPT. BRADDOCK: "TOUCHING DOWN ON ${meta.title}!"`;
    },
  });

  const btn = makeActionBtn(`ENTER ${meta.title}`, onArrive, '#16a34a');
  btn.id = 'btn-travel-arrive';
  btn.classList.add('rnr-btn-pulse');
  box.appendChild(btn);

  return {
    element: box,
    dispose() {
      disposeAnim();
    },
  };
}

/** Animated Division B -> Division A promotion fanfare cutscene with live golden badge transition. */
export function renderPromotionCutscene(champ: ChampionshipState, onContinue: () => void): CutsceneHandle {
  playPromotionFanfare();
  const box = makeCard('580px');
  const meta = PLANET_META[champ.planet];
  const nextIdx = PLANET_ORDER.indexOf(champ.planet) + 1;
  const nextMeta = nextIdx < PLANET_ORDER.length ? PLANET_META[PLANET_ORDER[nextIdx]!] : null;

  const title = document.createElement('div');
  title.innerText = `★ PROMOTED TO DIVISION A! ★`;
  title.className = 'rnr-logo-title';
  title.style.cssText = 'font-size: 16px; color: #fde047; text-shadow: 2px 2px 0 #000, 0 0 14px rgba(250,204,21,0.7);';
  box.appendChild(title);

  const sub = document.createElement('div');
  sub.innerText = `${meta.title} — ELITE BRACKET UNLOCKED (STEP 2 OF 2)`;
  sub.style.cssText = 'font-size: 9px; color: #7dd3fc;';
  box.appendChild(sub);

  // Live animated 16-bit promotion banner: DIV B -> ★ DIV A ★ with golden sparks
  const canvas = document.createElement('canvas');
  canvas.width = 520;
  canvas.height = 110;
  canvas.style.cssText = 'width:100%;height:110px;border:3px ridge #facc15;border-radius:4px;background:#09050a;display:block;';
  box.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  let rafId = 0;
  const t0 = performance.now();
  const drawFrame = (now: number) => {
    if (!ctx) return;
    const elapsed = (now - t0) / 1000;
    const prog = Math.min(1, elapsed / 1.4);
    ctx.fillStyle = '#09050c';
    ctx.fillRect(0, 0, 520, 110);

    // Golden speed-lines & celebration sparks
    for (let i = 0; i < 24; i++) {
      const sx = ((i * 73 + elapsed * 140) % 540) - 10;
      const sy = (i * 31) % 104 + 3;
      ctx.fillStyle = i % 3 === 0 ? '#fde047' : i % 3 === 1 ? '#f97316' : '#38bdf8';
      ctx.fillRect(sx, sy, i % 2 === 0 ? 6 : 3, 2);
    }

    // Left badge: DIV B (dimmed/completed)
    ctx.fillStyle = '#334155';
    ctx.fillRect(36, 30, 120, 50);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 3;
    ctx.strokeRect(36, 30, 120, 50);
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('DIV B ✓', 96, 60);

    // Animated progress arrow
    const arrowW = Math.round(130 * prog);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(174, 51, arrowW, 8);
    if (prog > 0.7) {
      ctx.beginPath();
      ctx.moveTo(304, 41);
      ctx.lineTo(324, 55);
      ctx.lineTo(304, 69);
      ctx.closePath();
      ctx.fill();
    }

    // Right badge: ★ DIV A ★ (glowing gold pulse)
    const pulse = 0.85 + 0.15 * Math.sin(elapsed * 7);
    ctx.save();
    ctx.translate(410, 55);
    const sc = 0.85 + 0.15 * prog + (prog >= 1 ? 0.04 * Math.sin(elapsed * 6) : 0);
    ctx.scale(sc, sc);
    ctx.fillStyle = `rgba(202, 138, 4, ${pulse})`;
    ctx.fillRect(-74, -28, 148, 56);
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 4;
    ctx.strokeRect(-74, -28, 148, 56);
    ctx.fillStyle = '#fef9c3';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('★ DIV A ★', 0, 6);
    ctx.restore();

    rafId = requestAnimationFrame(drawFrame);
  };
  rafId = requestAnimationFrame(drawFrame);

  const row = document.createElement('div');
  row.style.cssText = 'display: flex; align-items: center; gap: 14px; background: linear-gradient(180deg,#525866,#363b45); border: 3px outset #facc15; border-radius: 4px; padding: 12px; text-align: left;';
  row.appendChild(createDriverPortraitEl(champ.driver.id, 80));

  const copy = document.createElement('div');
  copy.style.cssText = 'font-size: 8px; line-height: 1.7; color: #f8fafc; text-shadow: 1px 1px 0 #000;';
  const nextGoalText = nextMeta
    ? `Earn <span style="color:#fde047;">${champ.pointsNeeded} PTS</span> in Division A to launch the spaceship to <span style="color:#7dd3fc;">${nextMeta.title}</span>!`
    : `Earn <span style="color:#fde047;">${champ.pointsNeeded} PTS</span> in Division A to win the Championship!`;
  copy.innerHTML = `
    <div style="color:#86efac;">"${champ.driver.name.toUpperCase()} CONQUERS DIVISION B!"</div>
    <div style="margin-top:5px;">Division A starts fresh at 0 PTS (tougher bracket). ${nextGoalText}</div>
    <div style="color:#7dd3fc; margin-top:5px;">NEW PASSWORD: ${encodePassword(champ)}</div>
  `;
  row.appendChild(copy);
  box.appendChild(row);

  const btn = makeActionBtn('ENTER DIVISION A HUB', onContinue, '#16a34a');
  btn.classList.add('rnr-btn-pulse');
  box.appendChild(btn);

  return { element: box, dispose() { cancelAnimationFrame(rafId); } };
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
