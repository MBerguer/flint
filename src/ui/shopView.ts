// src/ui/shopView.ts - Gordo's Hardware Shop UI & Catalog Model
// Sourced strictly from docs/RESEARCH.md sections 4.2 & 4.3

import type { ChampionshipState } from '../sim/championship';
import {
  CAR_CATALOG,
  PARTS_UPGRADES,
  ARMAMENTS,
  MAX_ARMAMENT_CHARGES,
} from '../sim/catalog';
import { createPixelCanvas, drawNpcPortrait } from './portraits';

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

export function renderShopView(
  body: HTMLElement,
  champ: ChampionshipState,
  onUpdated: () => void,
  onReturn: () => void,
): void {
  // Header row with Gordo's Saurion portrait and dialogue
  const row = document.createElement('div');
  row.style.cssText = 'display: flex; gap: 12px; align-items: center; background: #0f172a; padding: 10px; border-radius: 4px;';
  const { canvas, ctx } = createPixelCanvas(64, 64);
  canvas.style.width = '72px';
  canvas.style.height = '72px';
  drawNpcPortrait(ctx, 'gordo');
  row.appendChild(canvas);

  const txt = document.createElement('div');
  txt.style.cssText = 'font-size: 8px; color: #4ade80; text-align: left; line-height: 1.4;';
  txt.innerText = `"Gordo got prime racing hardware! What you buying?"`;
  row.appendChild(txt);
  body.appendChild(row);

  const balance = document.createElement('div');
  balance.style.cssText = 'color: #facc15; font-size: 10px; margin: 4px 0; text-align: right;';
  balance.innerText = `CASH: $${champ.money.toLocaleString()}`;
  body.appendChild(balance);

  const container = document.createElement('div');
  container.style.cssText = 'display: flex; flex-direction: column; gap: 6px; max-height: 280px; overflow-y: auto;';

  const items = getShopCatalogItems(champ);
  for (const item of items) {
    const r = document.createElement('div');
    r.style.cssText = 'display: flex; justify-content: space-between; align-items: center; background: #090e1a; padding: 6px 8px; font-size: 8px; border: 1px solid #1e293b;';

    const info = document.createElement('div');
    info.style.cssText = 'display: flex; flex-direction: column; gap: 2px; text-align: left;';
    const titleSpan = document.createElement('span');
    titleSpan.style.cssText = 'color: #f8fafc; font-weight: bold;';
    titleSpan.innerText = item.label;
    const subSpan = document.createElement('span');
    subSpan.style.cssText = 'color: #94a3b8; font-size: 7px;';
    subSpan.innerText = item.detail;
    info.append(titleSpan, subSpan);

    const btn = document.createElement('button');
    btn.style.cssText = 'padding: 6px 10px; font-family: inherit; font-size: 8px; border: none; border-radius: 3px; cursor: pointer;';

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
  returnBtn.style.cssText = 'margin-top: 8px; padding: 10px; font-family: inherit; font-size: 9px; background: #dc2626; color: #fff; border: none; border-radius: 4px; cursor: pointer; width: 100%;';
  returnBtn.onclick = onReturn;
  body.appendChild(returnBtn);
}
