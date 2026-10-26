import { DRIVERS, CAR_CATALOG, type ChampionshipState, canAdvance, advanceChampionship } from '../sim/championship';
import { encodePassword, decodePassword } from '../sim/password';

export type ScreenName =
  | 'title'
  | 'players'
  | 'difficulty'
  | 'driverSelect'
  | 'dealer'
  | 'hub'
  | 'shop'
  | 'bay2'
  | 'password'
  | 'race';

export interface ScreenManagerCallbacks {
  onStartRace: () => void;
  onOptions: () => void;
}

export class ScreenManager {
  private container: HTMLElement;
  private currentScreen: ScreenName = 'title';
  private champ: ChampionshipState;
  private callbacks: ScreenManagerCallbacks;
  private overlay: HTMLElement;

  constructor(parent: HTMLElement, champ: ChampionshipState, callbacks: ScreenManagerCallbacks) {
    this.container = parent;
    this.champ = champ;
    this.callbacks = callbacks;

    this.overlay = document.createElement('div');
    this.overlay.id = 'flow-container';
    this.overlay.style.cssText = `
      position: absolute;
      inset: 0;
      pointer-events: auto;
      font-family: monospace;
      user-select: none;
      z-index: 500;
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
      case 'title':
        this.renderTitle();
        break;
      case 'players':
        this.renderPlayers();
        break;
      case 'difficulty':
        this.renderDifficulty();
        break;
      case 'driverSelect':
        this.renderDriverSelect();
        break;
      case 'dealer':
        this.renderDealer();
        break;
      case 'hub':
        this.renderHub();
        break;
      case 'shop':
        this.renderShop();
        break;
      case 'bay2':
        this.renderBay2();
        break;
      case 'password':
        this.renderPassword();
        break;
      default:
        break;
    }
  }

  private createCard(title: string, width = '360px'): { box: HTMLElement; body: HTMLElement } {
    const box = document.createElement('div');
    box.style.cssText = `
      background: #0d1222;
      border: 4px solid #4a68aa;
      border-radius: 8px;
      box-shadow: 0 0 25px rgba(0, 160, 255, 0.4);
      padding: 24px;
      width: ${width};
      color: #fff;
      display: flex;
      flex-direction: column;
      gap: 16px;
      text-align: center;
    `;
    const h = document.createElement('div');
    h.innerText = title;
    h.style.cssText = 'font-size: 20px; font-weight: bold; color: #ffcc00; letter-spacing: 2px;';
    box.appendChild(h);

    const body = document.createElement('div');
    body.style.cssText = 'display: flex; flex-direction: column; gap: 12px;';
    box.appendChild(body);

    this.overlay.appendChild(box);
    return { box, body };
  }

  private createBtn(label: string, onClick: () => void, color = '#243b66'): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.innerText = label;
    btn.style.cssText = `
      background: ${color};
      border: 2px solid #5a7ab8;
      border-radius: 4px;
      color: #fff;
      font-family: inherit;
      font-size: 15px;
      font-weight: bold;
      padding: 10px 14px;
      cursor: pointer;
      transition: background 0.15s;
    `;
    btn.onmouseover = () => (btn.style.background = '#3b5f9e');
    btn.onmouseout = () => (btn.style.background = color);
    btn.onclick = onClick;
    return btn;
  }

  private renderTitle(): void {
    const { body } = this.createCard('ROCK N\' ROLL RACING');
    body.appendChild(this.createBtn('NEW GAME', () => this.setScreen('players'), '#d92626'));
    body.appendChild(this.createBtn('VS. MODE (2P SPLIT)', () => {
      this.champ.players = 2;
      this.callbacks.onStartRace();
    }, '#e76f51'));
    body.appendChild(this.createBtn('ENTER PASSWORD', () => this.setScreen('password'), '#2a9d8f'));
    body.appendChild(this.createBtn('OPTIONS / F/X', () => this.callbacks.onOptions()));
  }

  private renderPlayers(): void {
    const { body } = this.createCard('PLAYERS');
    body.appendChild(this.createBtn('ONE PLAYER', () => {
      this.champ.players = 1;
      this.setScreen('difficulty');
    }));
    body.appendChild(this.createBtn('TWO PLAYERS (SPLIT)', () => {
      this.champ.players = 2;
      this.setScreen('difficulty');
    }));
  }

  private renderDifficulty(): void {
    const { body } = this.createCard('SELECT SKILL LEVEL');
    body.appendChild(this.createBtn('ROOKIE (CHEM VI - BOGMIRE)', () => {
      this.champ.difficulty = 'rookie';
      this.setScreen('driverSelect');
    }));
    body.appendChild(this.createBtn('VETERAN (UP TO NHO)', () => {
      this.champ.difficulty = 'veteran';
      this.setScreen('driverSelect');
    }));
    body.appendChild(this.createBtn('WARRIOR (ALL 6 PLANETS)', () => {
      this.champ.difficulty = 'warrior';
      this.setScreen('driverSelect');
    }));
  }

  private selectedDriverIdx = 0;
  private renderDriverSelect(): void {
    const { box, body } = this.createCard('SELECT HERO', '400px');
    const d = DRIVERS[this.selectedDriverIdx]!;

    const info = document.createElement('div');
    info.style.cssText = 'background: #141c30; border: 2px solid #2a3d66; border-radius: 6px; padding: 14px;';
    info.innerHTML = `
      <div style="font-size: 18px; font-weight: bold; color: ${d.accentColor};">${d.name}</div>
      <div style="font-size: 13px; color: #88a; margin: 4px 0;">Home Planet: ${d.planet}</div>
      <div style="font-size: 14px; color: #44ff44; font-weight: bold; margin-top: 8px;">${d.bonus1} &bull; ${d.bonus2}</div>
    `;
    body.appendChild(info);

    const nav = document.createElement('div');
    nav.style.cssText = 'display: flex; gap: 8px; justify-content: space-between;';
    const prevBtn = this.createBtn('< PREV', () => {
      this.selectedDriverIdx = (this.selectedDriverIdx - 1 + DRIVERS.length) % DRIVERS.length;
      this.render();
    });
    const nextBtn = this.createBtn('NEXT >', () => {
      this.selectedDriverIdx = (this.selectedDriverIdx + 1) % DRIVERS.length;
      this.render();
    });
    nav.appendChild(prevBtn);
    nav.appendChild(nextBtn);
    body.appendChild(nav);

    body.appendChild(this.createBtn('CHOOSE DRIVER', () => {
      this.champ.driver = d;
      this.setScreen('dealer');
    }, '#2a9d8f'));
  }

  private renderDealer(): void {
    const { body } = this.createCard("FAST EDDIE'S MOTORS", '420px');
    const item = CAR_CATALOG[0]!; // Dirt devil

    const carCard = document.createElement('div');
    carCard.style.cssText = 'background: #141c30; border: 2px solid #2a3d66; border-radius: 6px; padding: 14px;';
    carCard.innerHTML = `
      <div style="font-size: 18px; font-weight: bold; color: #ffaa00;">${item.name}</div>
      <div style="font-size: 15px; color: #44ff44; margin: 6px 0;">PRICE: $${item.price.toLocaleString()}</div>
      <div style="font-size: 13px; color: #aaa; text-align: left; margin: 8px auto; width: 80%;">
        <div>ARMOR: ${'&#9632;'.repeat(item.armorMax)}</div>
        <div>TOP SPEED: ${'&#9632;'.repeat(item.topSpeed)}</div>
        <div>ACCELERATION: ${'&#9632;'.repeat(item.accel)}</div>
      </div>
    `;
    body.appendChild(carCard);

    body.appendChild(this.createBtn('PURCHASE VEHICLE', () => {
      this.champ.carModel = item.id;
      this.setScreen('hub');
    }, '#d92626'));
  }

  private renderHub(): void {
    const { body } = this.createCard('CHAMPIONSHIP HUB', '460px');
    const c = this.champ;

    const stats = document.createElement('div');
    stats.style.cssText = 'background: #141c30; border: 2px solid #2a3d66; border-radius: 6px; padding: 12px; font-size: 14px; text-align: left;';
    stats.innerHTML = `
      <div style="display: flex; justify-content: space-between; margin-bottom: 6px;">
        <span style="color: #ffcc00; font-weight: bold;">DRIVER: ${c.driver.name}</span>
        <span style="color: #44ff44; font-weight: bold;">CASH: $${c.money.toLocaleString()}</span>
      </div>
      <div style="display: flex; justify-content: space-between; margin-bottom: 6px;">
        <span style="color: #88bbff;">PLANET: ${c.planet.toUpperCase()} (DIV ${c.division})</span>
        <span style="color: #ff88ff;">RACE: ${c.raceNumber} of 8</span>
      </div>
      <div style="display: flex; justify-content: space-between;">
        <span style="color: #ffaa44;">POINTS: ${c.score}</span>
        <span style="color: #aaa;">NEEDED: ${c.pointsNeeded}</span>
      </div>
    `;
    body.appendChild(stats);

    body.appendChild(this.createBtn('START RACE', () => {
      this.callbacks.onStartRace();
    }, '#28a745'));

    const grid = document.createElement('div');
    grid.style.cssText = 'display: grid; grid-template-columns: 1fr 1fr; gap: 8px;';
    grid.appendChild(this.createBtn("GORDO'S SHOP", () => this.setScreen('shop')));
    grid.appendChild(this.createBtn('BAY 2 (ADVANCE)', () => this.setScreen('bay2')));
    grid.appendChild(this.createBtn("FAST EDDIE'S", () => this.setScreen('dealer')));
    grid.appendChild(this.createBtn('OPTIONS / F/X', () => this.callbacks.onOptions()));
    body.appendChild(grid);
  }

  private renderShop(): void {
    const { body } = this.createCard("GORDO'S EQUIPMENT SHOP", '420px');
    const c = this.champ;

    const balance = document.createElement('div');
    balance.style.cssText = 'color: #44ff44; font-weight: bold; margin-bottom: 4px;';
    balance.innerText = `YOUR CASH: $${c.money.toLocaleString()}`;
    body.appendChild(balance);

    const createUpgradeRow = (name: string, cost: number, onBuy: () => void) => {
      const row = document.createElement('div');
      row.style.cssText = 'display: flex; justify-content: space-between; align-items: center; background: #141c30; padding: 6px 12px; border-radius: 4px;';
      const title = document.createElement('span');
      title.innerText = `${name} ($${cost.toLocaleString()})`;
      const btn = this.createBtn('BUY', onBuy, c.money >= cost ? '#2a9d8f' : '#444');
      btn.style.padding = '6px 12px';
      row.appendChild(title);
      row.appendChild(btn);
      return row;
    };

    body.appendChild(createUpgradeRow('ARMOR UPGRADE', 2000, () => {
      if (c.money >= 2000) {
        c.money -= 2000;
        c.upgrades.armor += 1;
        this.render();
      }
    }));

    body.appendChild(createUpgradeRow('ENGINE UPGRADE', 2500, () => {
      if (c.money >= 2500) {
        c.money -= 2500;
        c.upgrades.engine += 1;
        this.render();
      }
    }));

    body.appendChild(createUpgradeRow('WEAPON AMMO PACK', 1000, () => {
      if (c.money >= 1000) {
        c.money -= 1000;
        c.upgrades.forward += 2;
        this.render();
      }
    }));

    body.appendChild(this.createBtn('RETURN TO HUB', () => this.setScreen('hub'), '#d92626'));
  }

  private renderBay2(): void {
    const { body } = this.createCard('BAY 2 / CAPTAIN BRADDOCK', '440px');
    const c = this.champ;
    const canAdv = canAdvance(c);
    const pwd = encodePassword(c);

    const msg = document.createElement('div');
    msg.style.cssText = 'background: #141c30; border: 2px solid #2a3d66; border-radius: 6px; padding: 14px; color: #ddd; font-style: italic;';
    msg.innerText = canAdv
      ? (c.division === 'B'
        ? `"Outstanding driving, hero! You've got the points to advance to Division A!"`
        : `"Sensational work! Ready to launch for space travel to the next planet!"`)
      : `"You ain't earned the right yet! You need ${c.pointsNeeded - c.score} more points to advance."`;
    body.appendChild(msg);

    const pwdBox = document.createElement('div');
    pwdBox.style.cssText = 'background: #090e1a; border: 1px solid #334e77; padding: 8px; border-radius: 4px; font-family: monospace; letter-spacing: 2px; color: #ffcc00;';
    pwdBox.innerText = `PASSWORD: ${pwd}`;
    body.appendChild(pwdBox);

    if (canAdv) {
      body.appendChild(this.createBtn(
        c.division === 'B' ? 'ADVANCE TO DIVISION A' : 'LAUNCH SPACE TRAVEL',
        () => {
          advanceChampionship(c);
          this.render();
        },
        '#28a745',
      ));
    }

    body.appendChild(this.createBtn('RETURN TO HUB', () => this.setScreen('hub')));
  }

  private renderPassword(): void {
    const { body } = this.createCard('ENTER PASSWORD', '380px');
    const input = document.createElement('input');
    input.type = 'text';
    input.placeholder = 'XXXX-XXXX-XXXX';
    input.maxLength = 14;
    input.style.cssText = 'background: #090e1a; border: 2px solid #3b5f9e; border-radius: 4px; color: #ffcc00; font-family: monospace; font-size: 16px; padding: 10px; text-align: center; text-transform: uppercase; letter-spacing: 2px;';
    body.appendChild(input);

    const feedback = document.createElement('div');
    feedback.style.cssText = 'color: #ef4444; font-size: 13px; min-height: 16px;';
    body.appendChild(feedback);

    body.appendChild(this.createBtn('RESTORE GAME', () => {
      const restored = decodePassword(input.value);
      if (restored) {
        Object.assign(this.champ, restored);
        this.setScreen('hub');
      } else {
        feedback.innerText = 'INVALID PASSWORD CHECKSUM';
      }
    }, '#28a745'));

    body.appendChild(this.createBtn('BACK TO TITLE', () => this.setScreen('title')));
  }
}
