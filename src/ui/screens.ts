import {
  DRIVERS,
  PLANET_BOSSES,
  PLANET_ORDER,
  PLANET_RACES_COUNT,
  type ChampionshipState,
  canAdvance,
} from '../sim/championship';
import type { ScreenName, ScreenManagerCallbacks } from './screenTypes';
import { createPixelCanvas, drawHubIcon } from './portraits';
import { applyScreenBackdrop, createDriverPortraitEl } from './artAssets';
import { renderShopView } from './shopView';
import { renderBay2View } from './bay2View';
import { renderDealerView, type DealerViewHandle } from './dealerView';
import { renderPasswordView } from './passwordView';
import { renderOnlineView, type OnlineViewHandle } from './onlineView';
import { onlineArena } from '../net/arenaRuntime';
import { buildBossPickerStrip } from './driverBossPicker';
import {
  renderTravelCutscene,
  renderPromotionCutscene,
  renderSeasonEndCutscene,
  renderEndingCutscene,
  type CutsceneHandle,
} from './cutscenes';
import { applyScreenTransition, ensureArcadeStyles } from './transitions';
import { getControlsSummaryText } from '../core/keyBindings';
import { isTouchDevice } from './touchControls';
import { playCashRegister, playUiClick } from '../audio/uiSfx';
import type { CarModelType } from '../render/carMesh';

export { type ScreenName, type ScreenManagerCallbacks } from './screenTypes';

export class ScreenManager {
  private container: HTMLElement;
  private currentScreen: ScreenName = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('arena') ? 'online' : 'title';
  private champ: ChampionshipState;
  private callbacks: ScreenManagerCallbacks;
  private overlay: HTMLElement;
  private selectedDriverIdx = 0;
  private dealerFromHub = false;
  private activeHandle: DealerViewHandle | CutsceneHandle | OnlineViewHandle | null = null;

  constructor(parent: HTMLElement, champ: ChampionshipState, callbacks: ScreenManagerCallbacks) {
    ensureArcadeStyles();
    this.container = parent;
    this.champ = champ;
    this.callbacks = callbacks;

    this.overlay = document.createElement('div');
    this.overlay.id = 'flow-container';
    this.overlay.style.cssText = `position:fixed;inset:0;width:100%;height:100%;background:#030712;background-image:repeating-linear-gradient(0deg,rgba(0,0,0,0.35) 0px,rgba(0,0,0,0.35) 2px,transparent 2px,transparent 4px);pointer-events:auto;font-family:'Press Start 2P',monospace;user-select:none;z-index:500;display:flex;flex-direction:column;align-items:center;justify-content:center;box-sizing:border-box;padding:max(12px,env(safe-area-inset-top,12px)) max(16px,env(safe-area-inset-right,16px)) max(12px,env(safe-area-inset-bottom,12px)) max(16px,env(safe-area-inset-left,16px));overflow:hidden;`;
    this.container.appendChild(this.overlay);
    this.render();
  }

  public getScreen(): ScreenName {
    return this.currentScreen;
  }

  public setScreen(screen: ScreenName): void {
    this.currentScreen = screen;
    this.render();
  }

  public render(): void {
    if (this.activeHandle) {
      this.activeHandle.dispose();
      this.activeHandle = null;
    }
    this.overlay.innerHTML = '';
    if (this.currentScreen === 'race') {
      this.overlay.style.display = 'none';
      return;
    }
    this.overlay.style.display = 'flex';
    this.overlay.style.alignItems = 'center';
    this.overlay.style.justifyContent = 'center';
    applyScreenBackdrop(this.overlay, this.currentScreen);

    switch (this.currentScreen) {
      case 'title': this.renderTitle(); break;
      case 'players': this.renderPlayers(); break;
      case 'difficulty': this.renderDifficulty(); break;
      case 'driverSelect': this.renderDriverSelect(); break;
      case 'dealer': this.renderDealer(); break;
      case 'hub': this.renderHub(); break;
      case 'shop': this.renderShop(); break;
      case 'bay2': this.renderBay2(); break;
      case 'travel': this.mountCutscene(renderTravelCutscene(this.champ, () => this.setScreen(onlineArena.role !== 'idle' ? 'online' : 'hub'))); break;
      case 'promotion': this.mountCutscene(renderPromotionCutscene(this.champ, () => this.setScreen('hub'))); break;
      case 'seasonEnd': this.mountCutscene(renderSeasonEndCutscene(this.champ, () => this.setScreen('hub'))); break;
      case 'ending':
        this.mountCutscene(renderEndingCutscene(
          this.champ,
          () => { this.callbacks.onNewGame?.(); this.setScreen('players'); },
          () => this.setScreen('title'),
        ));
        break;
      case 'password': this.renderPassword(); break;
      case 'online': this.mountCutscene(renderOnlineView(this.champ, () => this.callbacks.onStartRace(), () => this.setScreen('title'))); break;
      default: break;
    }
  }

  private mountCutscene(handle: CutsceneHandle): void {
    this.activeHandle = handle;
    this.overlay.appendChild(handle.element);
  }

  private createCard(title: string, width = '520px', glowTitle = false): { box: HTMLElement; body: HTMLElement } {
    const box = document.createElement('div');
    // Authentic SNES 1993 crimson-granite textured panel with beveled steel border
    box.style.cssText = `background:radial-gradient(circle at 20% 15%,rgba(115,20,20,0.95),rgba(48,8,10,0.96) 72%,rgba(26,4,6,0.98));backdrop-filter:blur(3px);border:4px ridge #9ca3af;border-radius:4px;box-shadow:inset 0 0 22px rgba(0,0,0,0.65),0 0 38px rgba(0,0,0,0.94);padding:16px;width:${width};max-width:95vw;max-height:92dvh;overflow-y:auto;-webkit-overflow-scrolling:touch;touch-action:pan-y;color:#fff;display:flex;flex-direction:column;gap:10px;text-align:center;box-sizing:border-box;`;
    const h = document.createElement('div');
    h.innerText = title;
    if (glowTitle) h.className = 'rnr-logo-title';
    h.style.cssText = `font-size: ${glowTitle ? '18px' : '13px'}; font-weight: bold; color: #facc15; letter-spacing: 1px; text-shadow: 2px 2px 0 #000, 0 0 8px rgba(250, 204, 21, 0.55); text-transform: uppercase;`;
    box.appendChild(h);

    const body = document.createElement('div');
    body.style.cssText = 'display: flex; flex-direction: column; gap: 10px;';
    box.appendChild(body);

    this.overlay.appendChild(box);
    applyScreenTransition(box);
    return { box, body };
  }

  private createBtn(label: string, onClick: () => void, color = '#1e3a8a'): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.innerText = label;
    btn.style.cssText = `background:${color};border:3px outset #60a5fa;border-radius:4px;color:#fff;font-family:inherit;font-size:11px;min-height:40px;padding:10px 12px;cursor:pointer;text-transform:uppercase;letter-spacing:1px;touch-action:manipulation;`;
    btn.onmousedown = () => (btn.style.borderStyle = 'inset');
    btn.onmouseup = () => (btn.style.borderStyle = 'outset');
    btn.onclick = () => { playUiClick(); onClick(); };
    return btn;
  }

  private renderTitle(): void {
    const { body } = this.createCard("ROCK N' ROLL RACING", '520px', true);
    const sub = document.createElement('div');
    sub.innerText = 'INTERPLANETARY MOTOR COMBAT • 1993 EDITION';
    sub.style.cssText = 'font-size: 8px; color: #38bdf8; margin-bottom: 6px; letter-spacing: 1px;';
    body.appendChild(sub);

    const newBtn = this.createBtn('NEW GAME', () => {
      this.callbacks.onNewGame?.();
      this.dealerFromHub = false;
      this.setScreen('players');
    }, '#dc2626');
    newBtn.classList.add('rnr-btn-pulse');
    body.appendChild(newBtn);

    if (this.champ.raceNumber > 1 || this.champ.score > 0 || this.champ.planet !== 'chem6') {
      body.appendChild(this.createBtn(
        `CONTINUE (${this.champ.planet.toUpperCase()} DIV ${this.champ.division})`,
        () => this.setScreen('hub'),
        '#16a34a',
      ));
    }

    if (!isTouchDevice()) {
      body.appendChild(this.createBtn('VS. MODE (2 PLAYERS)', () => { this.champ.players = 2; this.callbacks.onStartRace(); }, '#ea580c'));
    }
    body.append(
      this.createBtn('ONLINE ARENA (WEBRTC)', () => this.setScreen('online'), '#0284c7'),
      this.createBtn('ENTER PASSWORD', () => this.setScreen('password'), '#0d9488'),
      this.createBtn('OPTIONS / F/X', () => this.callbacks.onOptions(), '#4f46e5'),
    );
  }

  private renderPlayers(): void {
    const { body } = this.createCard('SELECT PLAYERS', '420px');
    body.appendChild(this.createBtn('ONE PLAYER', () => { this.champ.players = 1; this.setScreen('difficulty'); }));
    if (!isTouchDevice()) body.appendChild(this.createBtn('TWO PLAYERS (SPLIT)', () => { this.champ.players = 2; this.setScreen('difficulty'); }, '#ea580c'));
    body.appendChild(this.createBtn('BACK', () => this.setScreen('title'), '#475569'));
  }

  private renderDifficulty(): void {
    const { body } = this.createCard('SKILL LEVEL', '460px');
    body.append(
      this.createBtn('ROOKIE (CHEM VI - BOGMIRE)', () => { this.champ.difficulty = 'rookie'; this.setScreen('driverSelect'); }, '#16a34a'),
      this.createBtn('VETERAN (UP TO N.H.O.)', () => { this.champ.difficulty = 'veteran'; this.setScreen('driverSelect'); }, '#2563eb'),
      this.createBtn('WARRIOR (ALL 6 PLANETS)', () => { this.champ.difficulty = 'warrior'; this.setScreen('driverSelect'); }, '#dc2626'),
      this.createBtn('BACK', () => this.setScreen('players'), '#475569'),
    );
  }

  private renderDriverSelect(): void {
    const { body } = this.createCard("WHAT'S YOUR NAME, KID?", '520px');
    const d = DRIVERS[this.selectedDriverIdx]!;

    const card = document.createElement('div');
    card.style.cssText = 'display: flex; gap: 16px; align-items: center; background: #0f172a; padding: 12px; border: 2px solid #334155; border-radius: 4px;';
    card.appendChild(createDriverPortraitEl(d.id, 112));

    const info = document.createElement('div');
    info.style.cssText = 'text-align: left; font-size: 9px; display: flex; flex-direction: column; gap: 6px;';
    info.innerHTML = `
      <div style="font-size: 13px; color: ${d.accentColor}; font-weight: bold;">${d.name}</div>
      <div style="color: #94a3b8;">HOMEWORLD: ${d.planet.toUpperCase()}</div>
      <div style="color: #4ade80; margin-top: 4px;">★ ${d.bonus1}</div>
      ${d.bonus2 ? `<div style="color: #4ade80;">★ ${d.bonus2}</div>` : '<div style="color:#38bdf8;">★ SECRET VIKING CHAMPION</div>'}
    `;
    card.appendChild(info);
    body.appendChild(card);

    const nav = document.createElement('div');
    nav.style.cssText = 'display: flex; gap: 8px; justify-content: space-between;';
    nav.appendChild(this.createBtn('< PREV', () => {
      this.selectedDriverIdx = (this.selectedDriverIdx - 1 + DRIVERS.length) % DRIVERS.length;
      this.render();
    }));
    nav.appendChild(this.createBtn('NEXT >', () => {
      this.selectedDriverIdx = (this.selectedDriverIdx + 1) % DRIVERS.length;
      this.render();
    }));
    body.appendChild(nav);

    const chooseBtn = this.createBtn('CHOOSE DRIVER', () => {
      this.champ.driver = d;
      this.dealerFromHub = false;
      this.callbacks.onChampionshipUpdated?.();
      this.setScreen('dealer');
    }, '#16a34a');
    chooseBtn.classList.add('rnr-btn-pulse');
    body.appendChild(chooseBtn);
    body.appendChild(buildBossPickerStrip(this.champ, () => {
      this.dealerFromHub = false;
      this.callbacks.onChampionshipUpdated?.();
      this.setScreen('hub');
    }));
    body.appendChild(this.createBtn('BACK', () => this.setScreen('difficulty'), '#475569'));
  }

  private renderDealer(): void {
    const handle = renderDealerView(
      this.champ,
      (carId, colorHex) => {
        playCashRegister();
        this.champ.carModel = carId as CarModelType;
        this.champ.carColor = colorHex;
        this.dealerFromHub = true;
        this.callbacks.onChampionshipUpdated?.();
        this.setScreen('hub');
      },
      (_colorHex) => { playCashRegister(); this.callbacks.onChampionshipUpdated?.(); },
      () => this.setScreen(this.dealerFromHub ? 'hub' : 'driverSelect'),
    );
    this.activeHandle = handle;
    this.overlay.appendChild(handle.element);
  }

  private renderHub(): void {
    const { body } = this.createCard('CHAMPIONSHIP HUB', '580px');
    const c = this.champ;
    const boss = PLANET_BOSSES[c.planet];
    const totalRaces = PLANET_RACES_COUNT[c.planet];
    const readyToAdvance = canAdvance(c);
    const isDivA = c.division === 'A';
    const nextPlanetIdx = PLANET_ORDER.indexOf(c.planet) + 1;
    const nextPlanetName = nextPlanetIdx < PLANET_ORDER.length ? PLANET_ORDER[nextPlanetIdx]!.toUpperCase() : 'FINALS';
    const goalLabel = isDivA ? `WARP TO ${nextPlanetName}` : 'PROMOTE TO DIV A';
    const pct = Math.min(100, Math.round((c.score / Math.max(1, c.pointsNeeded)) * 100));

    // Unmistakable Division Banner (Silver Qualifier for Div B vs Glowing Gold Elite Banner for Div A!)
    const divBanner = document.createElement('div');
    divBanner.style.cssText = isDivA
      ? 'background:linear-gradient(90deg,#713f12,#ca8a04,#713f12);border:2px outset #fde047;border-radius:3px;padding:6px 10px;font-size:9px;color:#fef9c3;text-shadow:2px 2px 0 #000;letter-spacing:1px;'
      : 'background:linear-gradient(90deg,#1e293b,#475569,#1e293b);border:2px outset #94a3b8;border-radius:3px;padding:5px 10px;font-size:8px;color:#e2e8f0;text-shadow:1px 1px 0 #000;letter-spacing:1px;';
    divBanner.innerText = isDivA
      ? `★ ${c.planet.toUpperCase()} — DIVISION A (ELITE) • GOAL: ${goalLabel} ★`
      : `${c.planet.toUpperCase()} — DIVISION B (QUALIFIER) • GOAL: ${goalLabel}`;
    body.appendChild(divBanner);

    const row = document.createElement('div');
    row.style.cssText = 'display: flex; flex-wrap: wrap; justify-content: space-around; align-items: center; background: linear-gradient(180deg,#525866 0%,#363b45 100%); padding: 10px; border: 3px outset #9ca3af; border-radius: 4px; gap: 8px; box-shadow: inset 0 0 12px rgba(0,0,0,0.45);';

    const p1Col = document.createElement('div');
    p1Col.style.cssText = 'display: flex; flex-direction: column; align-items: center; gap: 4px; min-width: 90px;';
    p1Col.append(
      createDriverPortraitEl(c.driver.id, 72),
      Object.assign(document.createElement('div'), { innerText: c.driver.name, style: 'font-size: 8px; color: #facc15; text-shadow: 1px 1px 0 #000;' }),
      Object.assign(document.createElement('div'), { innerText: c.carModel.toUpperCase(), style: 'font-size: 7px; color: #7dd3fc;' }),
    );

    const mid = document.createElement('div');
    mid.style.cssText = 'font-size: 9px; text-align: center; line-height: 1.7; display: flex; flex-direction: column; gap: 3px; min-width: 210px; text-shadow: 1px 1px 0 #000;';
    mid.innerHTML = `
      <div style="color: ${isDivA ? '#fde047' : '#38bdf8'};">PLANET: ${c.planet.toUpperCase()} (DIV ${c.division})</div>
      <div style="color: #86efac;">CASH: $${c.money.toLocaleString()}</div>
      <div style="color: #fdba74;">RACE: ${Math.min(c.raceNumber, totalRaces)} OF ${totalRaces}</div>
      <div style="color: #f8fafc;">PTS: ${c.score} / ${c.pointsNeeded}</div>
      <div style="width:100%;height:8px;background:#0f172a;border:1px solid #9ca3af;border-radius:3px;overflow:hidden;">
        <div style="width:${pct}%;height:100%;background:${isDivA ? 'linear-gradient(90deg,#eab308,#fde047)' : 'linear-gradient(90deg,#0284c7,#38bdf8)'};"></div>
      </div>
      ${readyToAdvance ? `<div style="color:#fde047; font-size:8px; margin-top:2px;">★ BAY 2 READY: ${goalLabel}! ★</div>` : ''}
    `;

    const rivalCol = document.createElement('div');
    rivalCol.style.cssText = 'display: flex; flex-direction: column; align-items: center; gap: 4px; min-width: 90px;';
    rivalCol.append(
      createDriverPortraitEl('rip', 72),
      Object.assign(document.createElement('div'), { innerText: boss.name.toUpperCase(), style: 'font-size: 8px; color: #f87171;' }),
      Object.assign(document.createElement('div'), { innerText: boss.carModel.toUpperCase(), style: 'font-size: 7px; color: #94a3b8;' }),
    );

    row.append(p1Col, mid, rivalCol);
    body.appendChild(row);

    const iconsContainer = document.createElement('div');
    iconsContainer.style.cssText = 'display: grid; grid-template-columns: repeat(auto-fit, minmax(84px, 1fr)); gap: 6px; margin-top: 4px;';

    const addHubIcon = (iconId: 'race' | 'shop' | 'bay2' | 'dealer' | 'fx', label: string, onClick: () => void, highlight = false) => {
      const b = document.createElement('button');
      b.style.cssText = `display: flex; flex-direction: column; align-items: center; gap: 4px; background: ${highlight ? '#14532d' : '#1e293b'}; border: 2px outset ${highlight ? '#facc15' : '#475569'}; padding: 6px 2px; cursor: pointer; color: #fff; font-family: inherit; font-size: 7px;`;
      if (highlight) b.classList.add('rnr-btn-pulse');
      const { canvas, ctx } = createPixelCanvas(36, 36);
      drawHubIcon(ctx, iconId);
      b.append(canvas, Object.assign(document.createElement('span'), { innerText: label }));
      b.onclick = onClick;
      iconsContainer.appendChild(b);
    };

    addHubIcon('race', 'START RACE', () => this.callbacks.onStartRace());
    addHubIcon('shop', 'SHOP', () => this.setScreen('shop'));
    addHubIcon('bay2', 'BAY 2', () => this.setScreen('bay2'), readyToAdvance);
    addHubIcon('dealer', 'DEALER', () => { this.dealerFromHub = true; this.setScreen('dealer'); });
    addHubIcon('fx', 'F/X', () => this.callbacks.onOptions());

    body.appendChild(iconsContainer);

    if (!isTouchDevice()) {
      const ctrlHint = document.createElement('div');
      ctrlHint.style.cssText = 'font-size:7px;color:#94a3b8;background:#090e1a;border:1px solid #1e293b;border-radius:3px;padding:6px 8px;line-height:1.5;';
      ctrlHint.innerText = getControlsSummaryText();
      body.appendChild(ctrlHint);
    }
    body.appendChild(this.createBtn('TITLE MENU', () => this.setScreen('title'), '#475569'));
  }

  private renderShop(): void {
    const { body } = this.createCard("GORDO'S HARDWARE", '590px');
    renderShopView(body, this.champ, () => { playCashRegister(); this.callbacks.onChampionshipUpdated?.(); this.render(); }, () => this.setScreen('hub'));
  }

  private renderBay2(): void {
    const { body } = this.createCard('BAY 2 / CAPTAIN BRADDOCK', '540px');
    renderBay2View(
      body,
      this.champ,
      (l, fn, col) => this.createBtn(l, fn, col),
      () => this.callbacks.onChampionshipUpdated?.(),
      (s) => this.setScreen(s),
      () => this.render(),
    );
  }

  private renderPassword(): void {
    const { body } = this.createCard('ENTER PASSWORD', '480px');
    renderPasswordView(
      body,
      this.champ,
      (l, fn, col) => this.createBtn(l, fn, col),
      () => { this.dealerFromHub = true; this.callbacks.onChampionshipUpdated?.(); this.setScreen('hub'); },
      () => this.setScreen('title'),
    );
  }
}
