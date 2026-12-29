import {
  DRIVERS,
  PLANET_BOSSES,
  PLANET_RACES_COUNT,
  type ChampionshipState,
  canAdvance,
  advanceChampionship,
} from '../sim/championship';
import { encodePassword } from '../sim/password';
import type { ScreenName, ScreenManagerCallbacks } from './screenTypes';
import { createPixelCanvas, drawHubIcon } from './portraits';
import { applyScreenBackdrop, createDriverPortraitEl, createNpcPortraitEl } from './artAssets';
import { renderShopView } from './shopView';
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
    box.style.cssText = `background:rgba(8,15,30,0.88);backdrop-filter:blur(3px);border:4px outset #3b82f6;border-radius:4px;box-shadow:inset 0 0 18px rgba(0,30,80,0.85),0 0 36px rgba(0,0,0,0.92);padding:16px;width:${width};max-width:94vw;max-height:90dvh;overflow-y:auto;-webkit-overflow-scrolling:touch;touch-action:pan-y;color:#fff;display:flex;flex-direction:column;gap:10px;text-align:center;box-sizing:border-box;`;
    const h = document.createElement('div');
    h.innerText = title;
    if (glowTitle) h.className = 'rnr-logo-title';
    h.style.cssText = `font-size: ${glowTitle ? '18px' : '13px'}; font-weight: bold; color: #facc15; letter-spacing: 1px; text-shadow: 0 0 8px rgba(250, 204, 21, 0.6); text-transform: uppercase;`;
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
    const { body } = this.createCard('CHAMPIONSHIP HUB', '560px');
    const c = this.champ;
    const boss = PLANET_BOSSES[c.planet];
    const totalRaces = PLANET_RACES_COUNT[c.planet];
    const readyToAdvance = canAdvance(c);

    const row = document.createElement('div');
    row.style.cssText = 'display: flex; flex-wrap: wrap; justify-content: space-around; align-items: center; background: #0f172a; padding: 10px; border: 2px solid #334155; border-radius: 4px; gap: 8px;';

    const p1Col = document.createElement('div');
    p1Col.style.cssText = 'display: flex; flex-direction: column; align-items: center; gap: 4px; min-width: 90px;';
    p1Col.append(
      createDriverPortraitEl(c.driver.id, 72),
      Object.assign(document.createElement('div'), { innerText: c.driver.name, style: 'font-size: 8px; color: #facc15;' }),
      Object.assign(document.createElement('div'), { innerText: c.carModel.toUpperCase(), style: 'font-size: 7px; color: #38bdf8;' }),
    );

    const mid = document.createElement('div');
    mid.style.cssText = 'font-size: 9px; text-align: center; line-height: 1.7; display: flex; flex-direction: column; gap: 2px;';
    mid.innerHTML = `
      <div style="color: #38bdf8;">PLANET: ${c.planet.toUpperCase()} (DIV ${c.division})</div>
      <div style="color: #4ade80;">CASH: $${c.money.toLocaleString()}</div>
      <div style="color: #fb923c;">RACE: ${Math.min(c.raceNumber, totalRaces)} OF ${totalRaces}</div>
      <div style="color: #cbd5e1;">POINTS: ${c.score} / NEEDED: ${c.pointsNeeded}</div>
      ${readyToAdvance ? '<div style="color:#facc15; font-size:8px; margin-top:2px;">★ BAY 2 READY TO ADVANCE! ★</div>' : ''}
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
    const { body } = this.createCard("GORDO'S HARDWARE", '540px');
    renderShopView(body, this.champ, () => { playCashRegister(); this.callbacks.onChampionshipUpdated?.(); this.render(); }, () => this.setScreen('hub'));
  }

  private renderBay2(): void {
    const { body } = this.createCard('BAY 2 / CAPTAIN BRADDOCK', '520px');
    const c = this.champ;
    const canAdv = canAdvance(c);

    const row = document.createElement('div');
    row.style.cssText = 'display: flex; gap: 12px; align-items: center; background: #0f172a; padding: 10px; border-radius: 4px;';
    row.appendChild(createNpcPortraitEl('braddock', 76));

    const speech = document.createElement('div');
    speech.style.cssText = 'font-size: 8px; color: #facc15; text-align: left; line-height: 1.5;';
    speech.innerText = canAdv
      ? `"Outstanding driving, hero! You're cleared for launch!"`
      : `"You ain't earned the right yet! Need ${Math.max(0, c.pointsNeeded - c.score)} more points to advance."`;
    row.appendChild(speech);
    body.appendChild(row);

    const pwdBox = document.createElement('div');
    pwdBox.style.cssText = 'background: #090e1a; padding: 8px; font-size: 9px; color: #38bdf8; border: 1px solid #1e293b;';
    pwdBox.innerText = `PASSWORD: ${encodePassword(c)}`;
    body.appendChild(pwdBox);

    const floydHints = [
      "Keep your missiles primed for the corners—opponents can't dodge while sliding!",
      "Upgrade your armor before buying fancy engines. Dead racers win zero points!",
      "Drop mines right on the jump ramps. Sends them flying into the stratosphere!",
      "Watch the minimap for rival positions before taking tight turns.",
    ];
    const hintBox = document.createElement('div');
    hintBox.id = 'floyd-hint';
    hintBox.style.cssText = 'background: #090e1a; border-left: 3px solid #facc15; padding: 8px 10px; font-size: 8px; text-align: left; color: #cbd5e1; line-height: 1.4;';
    hintBox.innerHTML = `<span style="color:#facc15; font-weight:bold;">HINTS BY FLOYD:</span> "${floydHints[c.raceNumber % floydHints.length]}"`;
    body.appendChild(hintBox);

    if (canAdv) {
      const advBtn = this.createBtn(
        c.division === 'B' ? 'ADVANCE TO DIVISION A' : 'LAUNCH SPACE TRAVEL',
        () => {
          const res = advanceChampionship(c);
          this.callbacks.onChampionshipUpdated?.();
          if (res.status === 'promoted_division') this.setScreen('promotion');
          else if (res.status === 'promoted_planet') this.setScreen('travel');
          else if (res.status === 'won_game') this.setScreen('ending');
          else if (res.status === 'replayed_division') this.setScreen('seasonEnd');
          else this.render();
        },
        '#16a34a',
      );
      advBtn.classList.add('rnr-btn-pulse');
      body.appendChild(advBtn);
    }
    body.appendChild(this.createBtn('RETURN TO HUB', () => this.setScreen('hub')));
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
