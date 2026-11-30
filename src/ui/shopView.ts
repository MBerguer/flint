// src/ui/shopView.ts - Gordo's Hardware Shop UI & Catalog Model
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

  // Section 1: Equipment / Parts Upgrades (RESEARCH lines 468-474)
  // Armor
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

  // Engine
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

  // Shocks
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

  // Tires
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

  // Section 2: Armaments / Ammo Refills (RESEARCH lines 451-460)
  // Forward weapon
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

  // Drop weapon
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

  // Boost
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
  '"Gordo got prime racing hardware! What you buying?"',
  '"Sold! Buy two more and we\'ll give you a free haircut!"',
  '"Prime Saurion steel — bolted on tight! No refunds, no returns!"',
  '"Heh heh! That\'ll make Shred eat your exhaust!"',
  '"Installed! Try not to blow it up on lap one, kid!"',
];
let gordoJokeIdx = 0;

function renderPips(level: number, max: number, filledChar: string, emptyChar: string, color: string): string {
  return `<span style="color:${color}; letter-spacing:2px;">${filledChar.repeat(level)}</span><span style="color:#334155; letter-spacing:2px;">${emptyChar.repeat(Math.max(0, max - level))}</span>`;
}

export function renderShopView(
  body: HTMLElement,
  champ: ChampionshipState,
  onUpdated: () => void,
  onReturn: () => void,
): void {
  // Header row with Gordo's Saurion portrait and rotating joke dialogue (RESEARCH 4.4)
  const row = document.createElement('div');
  row.style.cssText = 'display: flex; gap: 12px; align-items: center; background: #0f172a; border: 2px solid #1e293b; padding: 10px; border-radius: 4px;';
  row.appendChild(createNpcPortraitEl('gordo', 76));

  const txt = document.createElement('div');
  txt.style.cssText = 'font-size: 8px; color: #4ade80; text-align: left; line-height: 1.5;';
  txt.innerText = GORDO_JOKES[gordoJokeIdx % GORDO_JOKES.length]!;
  row.appendChild(txt);
  body.appendChild(row);

  const balanceRow = document.createElement('div');
  balanceRow.style.cssText = 'display: flex; justify-content: space-between; align-items: center; font-size: 9px; margin: 2px 0;';
  balanceRow.innerHTML = `<span style="color:#38bdf8;">CAR: ${champ.carModel.toUpperCase()}</span><span style="color:#facc15;">CASH: $${champ.money.toLocaleString()}</span>`;
  body.appendChild(balanceRow);

  mountShopCarPreview3D(body, champ);

  const container = document.createElement('div');
  container.style.cssText = 'display: flex; flex-direction: column; gap: 6px; max-height: 245px; overflow-y: auto;';

  const items = getShopCatalogItems(champ);
  let lastCat: string | null = null;
  for (const item of items) {
    if (item.category !== lastCat) {
      lastCat = item.category;
      const sec = document.createElement('div');
      sec.style.cssText = 'font-size: 7px; color: #facc15; text-align: left; margin-top: 4px; border-bottom: 1px solid #334155; padding-bottom: 3px;';
      sec.innerText = item.category === 'parts'
        ? 'EQUIPMENT PARTS (PERMANENT FOR THIS CAR)'
        : 'ARMAMENTS (+1 SHOT — ALL CHARGES REFILL EVERY LAP)';
      container.appendChild(sec);
    }

    const r = document.createElement('div');
    r.style.cssText = 'display: flex; justify-content: space-between; align-items: center; background: #090e1a; padding: 7px 9px; font-size: 8px; border: 1px solid #1e293b; border-radius: 3px;';

    const info = document.createElement('div');
    info.style.cssText = 'display: flex; flex-direction: column; gap: 3px; text-align: left;';
    const titleSpan = document.createElement('span');
    titleSpan.style.cssText = 'color: #f8fafc; font-weight: bold;';
    titleSpan.innerText = item.label;

    const pipsHtml = item.category === 'parts'
      ? renderPips(
          item.id === 'armor' ? champ.upgrades.armor
            : item.id === 'engine' ? champ.upgrades.engine
              : item.id === 'shocks' ? (champ.upgrades.shocks ?? 0)
                : champ.upgrades.tires,
          3, '■', '□', '#38bdf8',
        )
      : renderPips(
          item.id === 'forward' ? champ.upgrades.forward
            : item.id === 'drop' ? champ.upgrades.drop
              : champ.upgrades.boost,
          MAX_ARMAMENT_CHARGES, '●', '○', '#f97316',
        );

    const subSpan = document.createElement('span');
    subSpan.style.cssText = 'color: #94a3b8; font-size: 7px;';
    subSpan.innerHTML = `${pipsHtml} &nbsp; ${item.detail}`;
    info.append(titleSpan, subSpan);

    const btn = document.createElement('button');
    btn.style.cssText = 'padding: 6px 10px; font-family: inherit; font-size: 8px; border: 2px outset #64748b; border-radius: 3px; cursor: pointer; min-width: 82px;';

    if (item.maxed) {
      btn.innerText = 'MAX';
      btn.style.background = '#334155';
      btn.style.color = '#94a3b8';
      btn.disabled = true;
    } else if (item.disabled) {
      btn.innerText = 'N/A';
      btn.style.background = '#1e293b';
      btn.style.color = '#64748b';
      btn.disabled = true;
    } else {
      const canAfford = champ.money >= item.cost;
      btn.innerText = `$${item.cost.toLocaleString()}`;
      btn.style.background = canAfford ? '#16a34a' : '#475569';
      btn.style.color = '#ffffff';
      btn.disabled = !canAfford;
      if (canAfford) {
        btn.onclick = () => {
          item.buy();
          gordoJokeIdx = (gordoJokeIdx + 1) % GORDO_JOKES.length;
          if (gordoJokeIdx === 0) gordoJokeIdx = 1;
          onUpdated();
        };
      }
    }

    r.append(info, btn);
    container.appendChild(r);
  }

  body.appendChild(container);

  // Return button
  const returnBtn = document.createElement('button');
  returnBtn.innerText = 'RETURN TO HUB';
  returnBtn.style.cssText = 'margin-top: 8px; padding: 10px; font-family: inherit; font-size: 9px; background: #dc2626; color: #fff; border: 3px outset #f87171; border-radius: 4px; cursor: pointer; width: 100%;';
  returnBtn.onclick = onReturn;
  body.appendChild(returnBtn);
}
