import { DRIVERS, CAR_CATALOG, type ChampionshipState, canAdvance, advanceChampionship } from '../sim/championship';
import { encodePassword, decodePassword } from '../sim/password';
import type { ScreenName, ScreenManagerCallbacks } from './screenTypes';
import { createPixelCanvas, drawDriverPortrait, drawNpcPortrait, drawHubIcon } from './portraits';

export { type ScreenName, type ScreenManagerCallbacks } from './screenTypes';

export class ScreenManager {
  private container: HTMLElement;
  private currentScreen: ScreenName = 'title';
  private champ: ChampionshipState;
  private callbacks: ScreenManagerCallbacks;
  private overlay: HTMLElement;
  private selectedDriverIdx = 0;

  constructor(parent: HTMLElement, champ: ChampionshipState, callbacks: ScreenManagerCallbacks) {
    this.container = parent;
    this.champ = champ;
    this.callbacks = callbacks;

    this.overlay = document.createElement('div');
    this.overlay.id = 'flow-container';
    this.overlay.style.cssText = `
      position: fixed;
      inset: 0;
      width: 100vw;
      height: 100vh;
      background: radial-gradient(circle at center, #0a1122 0%, #03060c 100%);
      pointer-events: auto;
      font-family: 'Press Start 2P', monospace;
      user-select: none;
      z-index: 500;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      box-sizing: border-box;
      padding: 16px;
    `;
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
    this.overlay.innerHTML = '';
    if (this.currentScreen === 'race') {
      this.overlay.style.display = 'none';
      return;
    }
    this.overlay.style.display = 'flex';
    this.overlay.style.alignItems = 'center';
    this.overlay.style.justifyContent = 'center';

    switch (this.currentScreen) {
      case 'title': this.renderTitle(); break;
      case 'players': this.renderPlayers(); break;
      case 'difficulty': this.renderDifficulty(); break;
      case 'driverSelect': this.renderDriverSelect(); break;
      case 'dealer': this.renderDealer(); break;
      case 'hub': this.renderHub(); break;
      case 'shop': this.renderShop(); break;
      case 'bay2': this.renderBay2(); break;
      case 'travel': this.renderTravel(); break;
      case 'password': this.renderPassword(); break;
      default: break;
    }
  }

  private createCard(title: string, width = '520px'): { box: HTMLElement; body: HTMLElement } {
    const box = document.createElement('div');
    box.style.cssText = `
      background: rgba(8, 14, 28, 0.98);
      border: 4px solid #3b5998;
      border-radius: 8px;
      box-shadow: 0 0 32px rgba(0, 140, 255, 0.5);
      padding: 24px;
      width: ${width};
      max-width: 95vw;
      max-height: 90vh;
      overflow-y: auto;
      color: #fff;
      display: flex;
      flex-direction: column;
      gap: 14px;
      text-align: center;
      box-sizing: border-box;
    `;
    const h = document.createElement('div');
    h.innerText = title;
    h.style.cssText = 'font-size: 13px; font-weight: bold; color: #facc15; letter-spacing: 1px;';
    box.appendChild(h);

    const body = document.createElement('div');
    body.style.cssText = 'display: flex; flex-direction: column; gap: 10px;';
    box.appendChild(body);

    this.overlay.appendChild(box);
    return { box, body };
  }

  private createBtn(label: string, onClick: () => void, color = '#1e3a8a'): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.innerText = label;
    btn.style.cssText = `background:${color};border:3px outset #60a5fa;border-radius:4px;color:#fff;font-family:inherit;font-size:11px;padding:10px 12px;cursor:pointer;text-transform:uppercase;letter-spacing:1px;`;
    btn.onmousedown = () => (btn.style.borderStyle = 'inset');
    btn.onmouseup = () => (btn.style.borderStyle = 'outset');
    btn.onclick = onClick;
    return btn;
  }

  private renderTitle(): void {
    const { body } = this.createCard("ROCK N' ROLL RACING", '500px');
    const sub = document.createElement('div');
    sub.innerText = 'INTERPLANETARY MOTOR COMBAT';
    sub.style.cssText = 'font-size: 9px; color: #38bdf8; margin-bottom: 8px;';
    body.appendChild(sub);

    body.append(
      this.createBtn('NEW GAME', () => this.setScreen('players'), '#dc2626'),
      this.createBtn('VS. MODE (2 PLAYERS)', () => { this.champ.players = 2; this.callbacks.onStartRace(); }, '#ea580c'),
      this.createBtn('ENTER PASSWORD', () => this.setScreen('password'), '#0d9488'),
      this.createBtn('OPTIONS / F/X', () => this.callbacks.onOptions(), '#4f46e5'),
    );
  }

  private renderPlayers(): void {
    const { body } = this.createCard('SELECT PLAYERS', '420px');
    body.append(
      this.createBtn('ONE PLAYER', () => { this.champ.players = 1; this.setScreen('difficulty'); }),
      this.createBtn('TWO PLAYERS (SPLIT)', () => { this.champ.players = 2; this.setScreen('difficulty'); }, '#ea580c'),
    );
  }

  private renderDifficulty(): void {
    const { body } = this.createCard('SKILL LEVEL', '450px');
    body.append(
      this.createBtn('ROOKIE (CHEM VI - BOGMIRE)', () => { this.champ.difficulty = 'rookie'; this.setScreen('driverSelect'); }, '#16a34a'),
      this.createBtn('VETERAN (UP TO NHO)', () => { this.champ.difficulty = 'veteran'; this.setScreen('driverSelect'); }, '#2563eb'),
      this.createBtn('WARRIOR (ALL 6 PLANETS)', () => { this.champ.difficulty = 'warrior'; this.setScreen('driverSelect'); }, '#dc2626'),
    );
  }

  private renderDriverSelect(): void {
    const { body } = this.createCard("WHAT'S YOUR NAME, KID?", '500px');
    const d = DRIVERS[this.selectedDriverIdx]!;

    const card = document.createElement('div');
    card.style.cssText = 'display: flex; gap: 16px; align-items: center; background: #0f172a; padding: 12px; border: 2px solid #334155; border-radius: 4px;';

    const { canvas, ctx } = createPixelCanvas(64, 64);
    canvas.style.width = '96px';
    canvas.style.height = '96px';
    drawDriverPortrait(ctx, d.id);
    card.appendChild(canvas);

    const info = document.createElement('div');
    info.style.cssText = 'text-align: left; font-size: 10px; display: flex; flex-direction: column; gap: 6px;';
    info.innerHTML = `
      <div style="font-size: 13px; color: ${d.accentColor}; font-weight: bold;">${d.name}</div>
      <div style="color: #94a3b8;">PLANET: ${d.planet.toUpperCase()}</div>
      <div style="color: #4ade80; margin-top: 4px;">${d.bonus1}</div>
      <div style="color: #4ade80;">${d.bonus2}</div>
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

    body.appendChild(this.createBtn('CHOOSE DRIVER', () => {
      this.champ.driver = d;
      this.setScreen('dealer');
    }, '#16a34a'));
  }

  private renderDealer(): void {
    const { body } = this.createCard("FAST EDDIE'S MOTORS", '500px');
    const item = CAR_CATALOG[0]!;

    const npcRow = document.createElement('div');
    npcRow.style.cssText = 'display: flex; gap: 12px; align-items: center; background: #0f172a; padding: 10px; border: 2px solid #334155; border-radius: 4px;';
    const { canvas, ctx } = createPixelCanvas(64, 64);
    canvas.style.width = '72px';
    canvas.style.height = '72px';
    drawNpcPortrait(ctx, 'eddie');
    npcRow.appendChild(canvas);

    const talk = document.createElement('div');
    talk.style.cssText = 'font-size: 9px; color: #facc15; text-align: left; line-height: 1.4;';
    talk.innerText = `"Welcome to Fast Eddie's! Got wheels that tear up the galaxy!"`;
    npcRow.appendChild(talk);
    body.appendChild(npcRow);

    const stats = document.createElement('div');
    stats.style.cssText = 'background: #090e1a; padding: 10px; font-size: 10px; text-align: left; border: 1px solid #1e293b;';
    stats.innerHTML = `
      <div style="color: #f97316; font-size: 12px; margin-bottom: 4px;">MODEL: ${item.name}</div>
      <div style="color: #4ade80; margin-bottom: 8px;">PRICE: $${item.price.toLocaleString()}</div>
      <div style="color: #94a3b8; line-height: 1.6;">
        <div>ARMOR: ${'&#9632;'.repeat(item.armorMax)}</div>
        <div>TOP SPEED: ${'&#9632;'.repeat(item.topSpeed)}</div>
        <div>ACCELERATION: ${'&#9632;'.repeat(item.accel)}</div>
      </div>
    `;
    body.appendChild(stats);

    body.appendChild(this.createBtn('PURCHASE VEHICLE', () => {
      this.champ.carModel = item.id;
      this.setScreen('hub');
    }, '#dc2626'));
  }

  private renderHub(): void {
    const { body } = this.createCard('CHAMPIONSHIP HUB', '540px');
    const c = this.champ;

    const row = document.createElement('div');
    row.style.cssText = 'display: flex; justify-content: space-between; align-items: center; background: #0f172a; padding: 10px; border: 2px solid #334155; border-radius: 4px;';

    // Player 1 portrait
    const p1Col = document.createElement('div');
    p1Col.style.cssText = 'display: flex; flex-direction: column; align-items: center; gap: 4px;';
    const { canvas: p1C, ctx: p1Ctx } = createPixelCanvas(64, 64);
    p1C.style.width = '60px'; p1C.style.height = '60px';
    drawDriverPortrait(p1Ctx, c.driver.id);
    p1Col.append(p1C, Object.assign(document.createElement('div'), { innerText: c.driver.name, style: 'font-size: 9px; color: #facc15;' }));

    // Center metrics
    const mid = document.createElement('div');
    mid.style.cssText = 'font-size: 9px; text-align: center; line-height: 1.6; display: flex; flex-direction: column; gap: 3px;';
    mid.innerHTML = `
      <div style="color: #38bdf8;">PLANET: ${c.planet.toUpperCase()} (DIV ${c.division})</div>
      <div style="color: #4ade80;">CASH: $${c.money.toLocaleString()}</div>
      <div style="color: #fb923c;">RACE: ${c.raceNumber} OF 8</div>
      <div style="color: #cbd5e1;">POINTS: ${c.score} / NEEDED: ${c.pointsNeeded}</div>
    `;

    // Local rival portrait (Rip or Shred)
    const rivalCol = document.createElement('div');
    rivalCol.style.cssText = 'display: flex; flex-direction: column; align-items: center; gap: 4px;';
    const { canvas: rC, ctx: rCtx } = createPixelCanvas(64, 64);
    rC.style.width = '60px'; rC.style.height = '60px';
    drawDriverPortrait(rCtx, 'tarquinn');
    rivalCol.append(rC, Object.assign(document.createElement('div'), { innerText: 'RIP', style: 'font-size: 9px; color: #f87171;' }));

    row.append(p1Col, mid, rivalCol);
    body.appendChild(row);

    // Five original icon buttons from RESEARCH.md 7.4
    const iconsContainer = document.createElement('div');
    iconsContainer.style.cssText = 'display: grid; grid-template-columns: repeat(5, 1fr); gap: 6px; margin-top: 6px;';

    const addHubIcon = (iconId: 'race' | 'shop' | 'bay2' | 'dealer' | 'fx', label: string, onClick: () => void) => {
      const b = document.createElement('button');
      b.style.cssText = 'display: flex; flex-direction: column; align-items: center; gap: 4px; background: #1e293b; border: 2px outset #475569; padding: 6px 2px; cursor: pointer; color: #fff; font-family: inherit; font-size: 7px;';
      const { canvas, ctx } = createPixelCanvas(36, 36);
      drawHubIcon(ctx, iconId);
      b.append(canvas, Object.assign(document.createElement('span'), { innerText: label }));
      b.onclick = onClick;
      iconsContainer.appendChild(b);
    };

    addHubIcon('race', 'START RACE', () => this.callbacks.onStartRace());
    addHubIcon('shop', 'SHOP', () => this.setScreen('shop'));
    addHubIcon('bay2', 'BAY 2', () => this.setScreen('bay2'));
    addHubIcon('dealer', 'DEALER', () => this.setScreen('dealer'));
    addHubIcon('fx', 'F/X', () => this.callbacks.onOptions());

    body.appendChild(iconsContainer);
  }

  private renderShop(): void {
    const { body } = this.createCard("GORDO'S GIFT SHOP", '480px');
    const c = this.champ;

    const row = document.createElement('div');
    row.style.cssText = 'display: flex; gap: 12px; align-items: center; background: #0f172a; padding: 8px; border-radius: 4px;';
    const { canvas, ctx } = createPixelCanvas(64, 64);
    canvas.style.width = '64px'; canvas.style.height = '64px';
    drawNpcPortrait(ctx, 'gordo');
    row.appendChild(canvas);

    const txt = document.createElement('div');
    txt.style.cssText = 'font-size: 8px; color: #4ade80; text-align: left; line-height: 1.4;';
    txt.innerText = `"Gordo got prime racing hardware! What you buying?"`;
    row.appendChild(txt);
    body.appendChild(row);

    const balance = document.createElement('div');
    balance.style.cssText = 'color: #facc15; font-size: 10px; margin: 4px 0;';
    balance.innerText = `CASH: $${c.money.toLocaleString()}`;
    body.appendChild(balance);

    const makeRow = (name: string, cost: number, onBuy: () => void) => {
      const r = document.createElement('div');
      r.style.cssText = 'display: flex; justify-content: space-between; align-items: center; background: #090e1a; padding: 8px; font-size: 9px;';
      r.append(Object.assign(document.createElement('span'), { innerText: `${name} ($${cost})` }), this.createBtn('BUY', onBuy, c.money >= cost ? '#16a34a' : '#475569'));
      return r;
    };

    body.append(
      makeRow('ARMOR +1', 2000, () => { if (c.money >= 2000) { c.money -= 2000; c.upgrades.armor += 1; this.render(); } }),
      makeRow('ENGINE +1', 2500, () => { if (c.money >= 2500) { c.money -= 2500; c.upgrades.engine += 1; this.render(); } }),
      makeRow('AMMO PACK', 1000, () => { if (c.money >= 1000) { c.money -= 1000; c.upgrades.forward += 2; this.render(); } }),
      this.createBtn('RETURN TO HUB', () => this.setScreen('hub'), '#dc2626')
    );
  }

  private renderBay2(): void {
    const { body } = this.createCard('BAY 2 / CAPTAIN BRADDOCK', '500px');
    const c = this.champ;
    const canAdv = canAdvance(c);

    const row = document.createElement('div');
    row.style.cssText = 'display: flex; gap: 12px; align-items: center; background: #0f172a; padding: 10px; border-radius: 4px;';
    const { canvas, ctx } = createPixelCanvas(64, 64);
    canvas.style.width = '72px'; canvas.style.height = '72px';
    drawNpcPortrait(ctx, 'braddock');
    row.appendChild(canvas);

    const speech = document.createElement('div');
    speech.style.cssText = 'font-size: 8px; color: #facc15; text-align: left; line-height: 1.5;';
    speech.innerText = canAdv
      ? `"Outstanding driving, hero! You're cleared for launch!"`
      : `"You ain't earned the right yet! Need ${c.pointsNeeded - c.score} more points to advance."`;
    row.appendChild(speech);
    body.appendChild(row);

    const pwdBox = document.createElement('div');
    pwdBox.style.cssText = 'background: #090e1a; padding: 8px; font-size: 9px; color: #38bdf8; border: 1px solid #1e293b;';
    pwdBox.innerText = `PASSWORD: ${encodePassword(c)}`;
    body.appendChild(pwdBox);

    if (canAdv) {
      body.appendChild(this.createBtn(
        c.division === 'B' ? 'ADVANCE TO DIVISION A' : 'LAUNCH SPACE TRAVEL',
        () => { advanceChampionship(c); if (c.division === 'B') this.setScreen('travel'); else this.render(); },
        '#16a34a',
      ));
    }
    body.appendChild(this.createBtn('RETURN TO HUB', () => this.setScreen('hub')));
  }

  private renderTravel(): void {
    const { body } = this.createCard('HYPERSPACE SPACE TRAVEL', '500px');
    const warpBox = document.createElement('div');
    warpBox.style.cssText = 'background: #030712; border: 2px solid #38bdf8; border-radius: 4px; padding: 20px; text-align: center; color: #38bdf8; font-size: 10px; line-height: 1.6;';
    warpBox.innerHTML = `<div>&starf; &starf; &starf;</div><div style="color: #facc15; margin: 6px 0;">WARPING TO: ${this.champ.planet.toUpperCase()}</div><div>INTERPLANETARY TRANSIT ENGAGED</div>`;
    body.append(warpBox, this.createBtn('ENTER NEW PLANET', () => this.setScreen('hub'), '#16a34a'));
  }

  private renderPassword(): void {
    const { body } = this.createCard('ENTER PASSWORD', '420px');
    const input = document.createElement('input');
    input.type = 'text';
    input.placeholder = 'XXXX-XXXX-XXXX';
    input.maxLength = 14;
    input.style.cssText = 'background: #090e1a; border: 2px solid #3b82f6; color: #facc15; font-family: inherit; font-size: 12px; padding: 10px; text-align: center; text-transform: uppercase;';

    const feedback = document.createElement('div');
    feedback.style.cssText = 'color: #ef4444; font-size: 8px; min-height: 12px;';

    body.append(
      input,
      feedback,
      this.createBtn('RESTORE GAME', () => {
        const restored = decodePassword(input.value);
        if (restored) { Object.assign(this.champ, restored); this.setScreen('hub'); }
        else { feedback.innerText = 'INVALID PASSWORD CHECKSUM'; }
      }, '#16a34a'),
      this.createBtn('BACK TO TITLE', () => this.setScreen('title'), '#475569')
    );
  }
}
