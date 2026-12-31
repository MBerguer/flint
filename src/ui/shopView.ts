// src/ui/shopView.ts - SNES-faithful clickable Gordo's Hardware Shop with progressive part artwork
// Sourced strictly from docs/RESEARCH.md sections 4.2 & 4.3

import type { ChampionshipState } from '../sim/championship';
import {
  CAR_CATALOG,
  PARTS_UPGRADES,
  ARMAMENTS,
  MAX_ARMAMENT_CHARGES,
} from '../sim/catalog';
import { createNpcPortraitEl } from './artAssets';
import { mountShopCarPreview3D } from './livePreview3d';
import {
  getArmamentSvg,
  getArmorSvg,
  getEngineSvg,
  getShocksSvg,
  getTiresSvg,
} from './shopPartArt';

export interface ShopCatalogItem {
  id: string;
  label: string;
  detail: string;
  category: 'parts' | 'armaments';
  cost: number;
  maxed: boolean;
  disabled: boolean;
  buy: () => void;
}

export function getShopCatalogItems(champ: ChampionshipState): ShopCatalogItem[] {
  const carDef = CAR_CATALOG.find((c) => c.id === champ.carModel) ?? CAR_CATALOG[0]!;
  const items: ShopCatalogItem[] = [];

  const armorLvl = champ.upgrades.armor;
  const nextArmor = PARTS_UPGRADES.armor[armorLvl + 1];
  items.push({
    id: 'armor',
    label: `ARMOR: ${PARTS_UPGRADES.armor[armorLvl]?.name ?? 'Stock'}`,
    detail: nextArmor ? `Next: ${nextArmor.name}` : 'Fully reinforced (6 spheres)',
    category: 'parts',
    cost: nextArmor?.price ?? 0,
    maxed: armorLvl >= 3,
    disabled: false,
    buy: () => {
      if (nextArmor && champ.money >= nextArmor.price) {
        champ.money -= nextArmor.price;
        champ.upgrades.armor += 1;
      }
    },
  });

  const engineLvl = champ.upgrades.engine;
  const nextEngine = PARTS_UPGRADES.engine[engineLvl + 1];
  items.push({
    id: 'engine',
    label: `ENGINE: ${PARTS_UPGRADES.engine[engineLvl]?.name ?? 'Stock'}`,
    detail: nextEngine ? `Next: ${nextEngine.name}` : 'Maximum horsepower',
    category: 'parts',
    cost: nextEngine?.price ?? 0,
    maxed: engineLvl >= 3,
    disabled: false,
    buy: () => {
      if (nextEngine && champ.money >= nextEngine.price) {
        champ.money -= nextEngine.price;
        champ.upgrades.engine += 1;
      }
    },
  });

  const shocksLvl = champ.upgrades.shocks ?? 0;
  const shocksAvailable = carDef.shocksUpgradable;
  const nextShocks = shocksAvailable ? PARTS_UPGRADES.shocks[shocksLvl + 1] : undefined;
  items.push({
    id: 'shocks',
    label: `SHOCKS: ${shocksAvailable ? (PARTS_UPGRADES.shocks[shocksLvl]?.name ?? 'Stock') : 'Not supported'}`,
    detail: shocksAvailable ? (nextShocks ? `Next: ${nextShocks.name}` : 'Maximum lift retention') : 'Vehicle hovers (no shocks)',
    category: 'parts',
    cost: nextShocks?.price ?? 0,
    maxed: shocksLvl >= 3,
    disabled: !shocksAvailable,
    buy: () => {
      if (nextShocks && champ.money >= nextShocks.price) {
        champ.money -= nextShocks.price;
        champ.upgrades.shocks = shocksLvl + 1;
      }
    },
  });

  const tiresLvl = champ.upgrades.tires;
  const tiresAvailable = carDef.tiresUpgradable;
  const nextTires = tiresAvailable ? PARTS_UPGRADES.tires[tiresLvl + 1] : undefined;
  items.push({
    id: 'tires',
    label: `TIRES: ${tiresAvailable ? (PARTS_UPGRADES.tires[tiresLvl]?.name ?? 'Stock') : 'Not supported'}`,
    detail: tiresAvailable ? (nextTires ? `Next: ${nextTires.name}` : 'Maximum track grip') : 'Vehicle uses treads/hovers',
    category: 'parts',
    cost: nextTires?.price ?? 0,
    maxed: tiresLvl >= 3,
    disabled: !tiresAvailable,
    buy: () => {
      if (nextTires && champ.money >= nextTires.price) {
        champ.money -= nextTires.price;
        champ.upgrades.tires += 1;
      }
    },
  });

  const fwdDef = Object.values(ARMAMENTS).find((a) => a.name === carDef.forwardWeapon && a.slot === 'forward');
  const fwdCharges = champ.upgrades.forward;
  const fwdCost = fwdDef?.pricePerCharge ?? 14000;
  items.push({
    id: 'forward',
    label: `${carDef.forwardWeapon} (+1 shot)`,
    detail: `Charges: ${fwdCharges}/${MAX_ARMAMENT_CHARGES}`,
    category: 'armaments',
    cost: fwdCost,
    maxed: fwdCharges >= MAX_ARMAMENT_CHARGES,
    disabled: false,
    buy: () => {
      if (champ.money >= fwdCost && fwdCharges < MAX_ARMAMENT_CHARGES) {
        champ.money -= fwdCost;
        champ.upgrades.forward += 1;
      }
    },
  });

  const dropDef = Object.values(ARMAMENTS).find((a) => a.name === carDef.dropWeapon && a.slot === 'drop');
  const dropCharges = champ.upgrades.drop;
  const dropCost = dropDef?.pricePerCharge ?? 20000;
  items.push({
    id: 'drop',
    label: `${carDef.dropWeapon} (+1 shot)`,
    detail: `Charges: ${dropCharges}/${MAX_ARMAMENT_CHARGES}`,
    category: 'armaments',
    cost: dropCost,
    maxed: dropCharges >= MAX_ARMAMENT_CHARGES,
    disabled: false,
    buy: () => {
      if (champ.money >= dropCost && dropCharges < MAX_ARMAMENT_CHARGES) {
        champ.money -= dropCost;
        champ.upgrades.drop += 1;
      }
    },
  });

  const boostDef = Object.values(ARMAMENTS).find((a) => a.name === carDef.boost && a.slot === 'boost');
  const boostCharges = champ.upgrades.boost;
  const boostCost = boostDef?.pricePerCharge ?? 6000;
  items.push({
    id: 'boost',
    label: `${carDef.boost} (+1 charge)`,
    detail: `Charges: ${boostCharges}/${MAX_ARMAMENT_CHARGES}`,
    category: 'armaments',
    cost: boostCost,
    maxed: boostCharges >= MAX_ARMAMENT_CHARGES,
    disabled: false,
    buy: () => {
      if (champ.money >= boostCost && boostCharges < MAX_ARMAMENT_CHARGES) {
        champ.money -= boostCost;
        champ.upgrades.boost += 1;
      }
    },
  });

  return items;
}

const GORDO_JOKES = [
  '"Gordo got prime racing hardware! Click any part to upgrade!"',
  '"Sold! Buy two more and we\'ll give you a free haircut!"',
  '"Prime Saurion steel — bolted on tight! No refunds!"',
  '"Heh heh! That\'ll make Shred eat your exhaust!"',
  '"Installed! Try not to blow it up on lap one, kid!"',
];
let gordoJokeIdx = 0;

function renderPips(level: number, max: number, color: string): string {
  return `<span style="color:${color};letter-spacing:2px;">${'■'.repeat(level)}</span><span style="color:#334155;letter-spacing:2px;">${'□'.repeat(Math.max(0, max - level))}</span>`;
}

function getItemArt(item: ShopCatalogItem, champ: ChampionshipState): string {
  if (item.id === 'engine') return getEngineSvg(champ.upgrades.engine);
  if (item.id === 'armor') return getArmorSvg(champ.upgrades.armor);
  if (item.id === 'shocks') return getShocksSvg(champ.upgrades.shocks ?? 0);
  if (item.id === 'tires') return getTiresSvg(champ.upgrades.tires);
  return getArmamentSvg(item.id as 'forward' | 'drop' | 'boost', champ.carModel);
}

function getItemLevel(item: ShopCatalogItem, champ: ChampionshipState): number {
  if (item.id === 'engine') return champ.upgrades.engine;
  if (item.id === 'armor') return champ.upgrades.armor;
  if (item.id === 'shocks') return champ.upgrades.shocks ?? 0;
  if (item.id === 'tires') return champ.upgrades.tires;
  if (item.id === 'forward') return champ.upgrades.forward;
  if (item.id === 'drop') return champ.upgrades.drop;
  return champ.upgrades.boost;
}

export function renderShopView(
  body: HTMLElement,
  champ: ChampionshipState,
  onUpdated: () => void,
  onReturn: () => void,
): void {
  // SNES-authentic header: Gordo portrait left + beveled stone-steel info plaque right
  const header = document.createElement('div');
  header.style.cssText = 'display:flex;gap:10px;align-items:stretch;';
  const portraitWrap = document.createElement('div');
  portraitWrap.style.cssText = 'border:3px ridge #9ca3af;background:#111318;padding:2px;flex-shrink:0;display:flex;align-items:center;';
  portraitWrap.appendChild(createNpcPortraitEl('gordo', 74));

  const plaque = document.createElement('div');
  plaque.style.cssText = 'flex:1;background:linear-gradient(180deg,#525866 0%,#3a3f4a 100%);border:3px outset #9ca3af;border-radius:3px;padding:8px 10px;text-align:left;display:flex;flex-direction:column;justify-content:space-between;gap:4px;box-shadow:inset 0 0 10px rgba(0,0,0,0.45);';

  const statusLine = document.createElement('div');
  statusLine.style.cssText = 'display:flex;justify-content:space-between;font-size:8px;';
  statusLine.innerHTML = `<span style="color:#f8fafc;">${champ.carModel.toUpperCase()}</span><span style="color:#facc15;">CASH: $${champ.money.toLocaleString()}</span>`;

  const inspectLine = document.createElement('div');
  inspectLine.style.cssText = 'font-size:8px;color:#38bdf8;min-height:14px;';
  inspectLine.innerText = 'CLICK ANY PART TILE BELOW TO UPGRADE';

  const quoteLine = document.createElement('div');
  quoteLine.style.cssText = 'font-size:7px;color:#86efac;line-height:1.4;';
  quoteLine.innerText = GORDO_JOKES[gordoJokeIdx % GORDO_JOKES.length]!;

  plaque.append(statusLine, inspectLine, quoteLine);
  header.append(portraitWrap, plaque);
  body.appendChild(header);

  mountShopCarPreview3D(body, champ);

  const items = getShopCatalogItems(champ);
  const parts = items.filter((i) => i.category === 'parts');
  const arms = items.filter((i) => i.category === 'armaments');

  const buildTile = (item: ShopCatalogItem): HTMLButtonElement => {
    const canAfford = !item.maxed && !item.disabled && champ.money >= item.cost;
    const lvl = getItemLevel(item, champ);
    const max = item.category === 'parts' ? 3 : MAX_ARMAMENT_CHARGES;

    const tile = document.createElement('button');
    tile.type = 'button';
    tile.disabled = !canAfford;
    tile.style.cssText = `
      display:flex;flex-direction:column;align-items:center;justify-content:space-between;gap:3px;
      padding:7px 5px;border-radius:4px;font-family:inherit;text-align:center;
      background:${item.maxed ? 'linear-gradient(180deg,#1e3a2f,#0f241c)' : canAfford ? 'linear-gradient(180deg,#2b3344,#151a24)' : 'linear-gradient(180deg,#1c1f28,#101218)'};
      border:3px outset ${item.maxed ? '#22c55e' : canAfford ? '#facc15' : '#475569'};
      cursor:${canAfford ? 'pointer' : 'default'};opacity:${item.disabled ? '0.45' : '1'};
      transition:transform 0.08s, border-color 0.12s;
    `;

    const artWrap = document.createElement('div');
    artWrap.style.cssText = 'height:46px;display:flex;align-items:center;justify-content:center;';
    artWrap.innerHTML = getItemArt(item, champ);

    const shortTitle = item.label.split(':')[0]!.replace(' (+1 shot)', '').replace(' (+1 charge)', '');
    const nameEl = document.createElement('div');
    nameEl.style.cssText = 'font-size:7px;color:#f8fafc;line-height:1.25;';
    nameEl.innerText = shortTitle;

    const subEl = document.createElement('div');
    subEl.style.cssText = 'font-size:6px;color:#94a3b8;line-height:1.2;min-height:10px;';
    subEl.innerText = item.category === 'parts'
      ? (item.label.split(':')[1]?.trim() ?? '')
      : `${lvl}/${max} SHOTS`;

    const pipsEl = document.createElement('div');
    pipsEl.style.cssText = 'font-size:7px;line-height:1;';
    pipsEl.innerHTML = renderPips(lvl, max, item.category === 'parts' ? '#38bdf8' : '#f97316');

    const priceEl = document.createElement('div');
    priceEl.style.cssText = `font-size:7px;padding:2px 6px;border-radius:2px;margin-top:2px;background:${item.maxed ? '#166534' : canAfford ? '#16a34a' : '#334155'};color:${item.maxed ? '#bbf7d0' : '#fff'};`;
    priceEl.innerText = item.maxed ? 'MAX' : item.disabled ? 'N/A' : `$${item.cost.toLocaleString()}`;

    tile.append(artWrap, nameEl, subEl, pipsEl, priceEl);

    tile.onmouseenter = () => {
      inspectLine.innerText = item.maxed
        ? `${item.label} — MAXED OUT`
        : item.disabled
          ? `${item.label} — ${item.detail}`
          : `${item.detail.toUpperCase()} • COST: $${item.cost.toLocaleString()}`;
      if (canAfford) tile.style.transform = 'scale(1.03)';
    };
    tile.onmouseleave = () => {
      tile.style.transform = 'scale(1)';
    };

    if (canAfford) {
      tile.onclick = () => {
        item.buy();
        gordoJokeIdx = (gordoJokeIdx + 1) % GORDO_JOKES.length;
        if (gordoJokeIdx === 0) gordoJokeIdx = 1;
        onUpdated();
      };
    }
    return tile;
  };

  const partsTitle = document.createElement('div');
  partsTitle.style.cssText = 'font-size:7px;color:#facc15;text-align:left;border-bottom:2px solid #7f1d1d;padding-bottom:2px;';
  partsTitle.innerText = 'EQUIPMENT PARTS — CLICK TILE TO INSTALL NEXT TIER';
  body.appendChild(partsTitle);

  const partsGrid = document.createElement('div');
  partsGrid.style.cssText = 'display:grid;grid-template-columns:repeat(4,1fr);gap:6px;';
  for (const item of parts) partsGrid.appendChild(buildTile(item));
  body.appendChild(partsGrid);

  const armsTitle = document.createElement('div');
  armsTitle.style.cssText = 'font-size:7px;color:#facc15;text-align:left;border-bottom:2px solid #7f1d1d;padding-bottom:2px;margin-top:2px;';
  armsTitle.innerText = 'ARMAMENTS — CLICK TILE FOR +1 CHARGE (REFILLS EVERY LAP)';
  body.appendChild(armsTitle);

  const armsGrid = document.createElement('div');
  armsGrid.style.cssText = 'display:grid;grid-template-columns:repeat(3,1fr);gap:6px;';
  for (const item of arms) armsGrid.appendChild(buildTile(item));
  body.appendChild(armsGrid);

  const returnBtn = document.createElement('button');
  returnBtn.innerText = 'RETURN TO HUB';
  returnBtn.style.cssText = 'margin-top:4px;padding:10px;font-family:inherit;font-size:9px;background:#b91c1c;color:#fff;border:3px outset #fca5a5;border-radius:4px;cursor:pointer;width:100%;';
  returnBtn.onclick = onReturn;
  body.appendChild(returnBtn);
}
