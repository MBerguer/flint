import { WEAPON, RACE, JUMP, PLATEAU_BASE } from '../data/tuning';
import type { Vec2, InputState } from './types';
import type { CarState } from './car';
import { carSpeed } from './car';
import type { TrackGeometry } from './track';
import { projectOnTrack } from './track';
import { findSafeRespawnSample } from './trackStateMachine';
import type { SimEvent } from './events';
import { areTeammates, type TeamMode } from './edition2027';
import { guideHomingMissile } from './missileHoming';

export type ProjectileKind = 'plasma' | 'missile' | 'beam';
export type DropKind = 'oil' | 'mine' | 'scatter';

export interface Projectile {
  id: number;
  ownerIndex: number;
  kind?: ProjectileKind;
  pos: Vec2;
  vel: Vec2;
  z: number;
  damage: number;
  life: number;
}

export interface Mine {
  id: number;
  ownerIndex: number;
  kind?: DropKind;
  pos: Vec2;
  z: number;
  damage: number;
  life: number;
}

export interface Pickup {
  id: number;
  kind: 'money' | 'armor';
  pos: Vec2;
  z: number;
  active: boolean;
  respawnTime: number;
}

export interface ExplosionEvent {
  pos: Vec2;
  z: number;
  time: number;
}

export interface CombatState {
  projectiles: Projectile[];
  mines: Mine[];
  pickups: Pickup[];
  explosions: ExplosionEvent[];
  events: SimEvent[];
  nextId: number;
  rapidFireCounts?: number[];
  rapidFireTimers?: number[];
}

export function createCombatState(track: TrackGeometry): CombatState {
  const pickups: Pickup[] = [];
  let nextId = 1;

  // Place a few money and armor pickups along the track length
  const sampleCount = track.samples.length;
  if (sampleCount > 20) {
    const intervals = [0.2, 0.4, 0.6, 0.8];
    for (let i = 0; i < intervals.length; i++) {
      const idx = Math.floor(sampleCount * intervals[i]!);
      const smp = track.samples[idx]!;
      pickups.push({
        id: nextId++,
        kind: i % 2 === 0 ? 'money' : 'armor',
        pos: { x: smp.pos.x, y: smp.pos.y },
        z: PLATEAU_BASE + smp.z + 0.8,
        active: true,
        respawnTime: 0,
      });
    }
  }

  return {
    projectiles: [],
    mines: [],
    pickups,
    explosions: [],
    events: [],
    nextId,
  };
}

const PROJECTILE_HIT_RADIUS = 1.8;
const MINE_TRIGGER_RADIUS = 1.6;
const PICKUP_TRIGGER_RADIUS = 2.0;

export function stepCombat(
  combat: CombatState,
  cars: CarState[],
  inputs: InputState[],
  track: TrackGeometry,
  dt: number,
  teamMode: TeamMode = 'ffa',
): void {
  combat.events = [];

  // 1. Process car inputs (fire, drop, boost)
  for (let i = 0; i < cars.length; i++) {
    const car = cars[i]!;
    const input = inputs[i] ?? { fire: false, drop: false, boost: false };
    if (car.armor <= 0 || !car.grounded) continue;

    if (car.fireCooldown > 0) car.fireCooldown -= dt;
    if (car.dropCooldown > 0) car.dropCooldown -= dt;

    // Forward weapon (VK Plasma Rifle / homing Rogue Missile / Sundog Beam per vehicle)
    if (input.fire && car.fireCooldown <= 0 && (car.charges > 0 || car.forwardCharges > 0)) {
      car.fireCooldown = 0.5;
      if (car.forwardCharges > 0) {
        car.forwardCharges--;
        car.charges = car.forwardCharges;
      } else if (car.charges > 0) {
        car.charges--;
        car.forwardCharges = car.charges;
      }

      const fwd = { x: Math.cos(car.heading), y: Math.sin(car.heading) };
      const isMissile = car.model === 'airBlade' || car.model === 'battleTrak';
      const isBeam = car.model === 'havac';
      const kind: ProjectileKind = isBeam ? 'beam' : isMissile ? 'missile' : 'plasma';
      const speed = isBeam ? 115 : isMissile ? WEAPON.MISSILE_SPEED : WEAPON.PLASMA_SPEED;
      const damage = isBeam ? 90 : isMissile ? WEAPON.MISSILE_DMG : WEAPON.PLASMA_DMG;
      const life = isBeam ? 0.9 : isMissile ? 1.5 : 1.2;
      combat.projectiles.push({
        id: combat.nextId++,
        ownerIndex: i,
        kind,
        pos: { x: car.pos.x + fwd.x * 2.5, y: car.pos.y + fwd.y * 2.5 },
        vel: { x: fwd.x * speed, y: fwd.y * speed },
        z: car.z + 0.4,
        damage,
        life,
      });
      combat.events.push({ type: 'weapon_fire', carIndex: i });
      // Track rapid barrage (3+ shots within 2.4s -> "unleashes hot fury!")
      if (!combat.rapidFireCounts) combat.rapidFireCounts = [];
      if (!combat.rapidFireTimers) combat.rapidFireTimers = [];
      const prevT = combat.rapidFireTimers[i] ?? 0;
      const count = prevT > 0 ? (combat.rapidFireCounts[i] ?? 0) + 1 : 1;
      combat.rapidFireCounts[i] = count;
      combat.rapidFireTimers[i] = 2.4;
      if (count === 3) {
        combat.events.push({ type: 'hot_fury', carIndex: i });
      }
    }
    if (combat.rapidFireTimers?.[i] && combat.rapidFireTimers[i]! > 0) {
      combat.rapidFireTimers[i] = Math.max(0, combat.rapidFireTimers[i]! - dt);
    }

    // Drop weapon (BF's Slip Sauce oil / Bear Claw Mine / KO Scatter Pack 3x mines)
    if (input.drop && car.dropCooldown <= 0 && car.dropCharges > 0) {
      car.dropCooldown = 1.0;
      car.dropCharges--;
      const fwd = { x: Math.cos(car.heading), y: Math.sin(car.heading) };
      const right = { x: -fwd.y, y: fwd.x };
      const basePos = { x: car.pos.x - fwd.x * 2.7, y: car.pos.y - fwd.y * 2.7 };
      if (car.model === 'dirtDevil' || car.model === 'marauder') {
        combat.mines.push({
          id: combat.nextId++,
          ownerIndex: i,
          kind: 'oil',
          pos: basePos,
          z: car.z,
          damage: 0,
          life: 16,
        });
      } else if (car.model === 'battleTrak' || car.model === 'havac') {
        for (const lat of [-2.0, 0, 2.0]) {
          combat.mines.push({
            id: combat.nextId++,
            ownerIndex: i,
            kind: 'scatter',
            pos: { x: basePos.x + right.x * lat, y: basePos.y + right.y * lat },
            z: car.z,
            damage: WEAPON.SCATTER_DMG,
            life: WEAPON.SCATTER_DURATION,
          });
        }
      } else {
        combat.mines.push({
          id: combat.nextId++,
          ownerIndex: i,
          kind: 'mine',
          pos: basePos,
          z: car.z,
          damage: WEAPON.BEAR_CLAW_DMG,
          life: 15,
        });
      }
      combat.events.push({ type: 'mine_drop', carIndex: i });
    }

    // Boost slot: Jump Jets (Dirt Devil & Marauder ONLY — pure jump, NO nitro!) vs Nitro (Air Blade / Battle Trak / Havac — pure nitro, NO jump!)
    const isJumper = car.model === 'dirtDevil' || car.model === 'marauder';
    if (input.boost && car.boostCharges > 0 && car.boostTimer <= 0) {
      car.boostCharges--;
      if (isJumper) {
        car.vz = JUMP.JET_VY;
        car.grounded = false;
        car.boostTimer = 0.25; // brief re-trigger cooldown only (no nitro acceleration)
        combat.events.push({ type: 'jump', carIndex: i });
      } else {
        car.boostTimer = JUMP.NITRO_DURATION;
        combat.events.push({ type: 'nitro_boost', carIndex: i });
      }
    }

    // Apply active nitro boost (strictly for nitro-equipped vehicles; jumpers do NOT get nitro thrust)
    if (car.boostTimer > 0) {
      car.boostTimer = Math.max(0, car.boostTimer - dt);
      if (!isJumper) {
        const fwd = { x: Math.cos(car.heading), y: Math.sin(car.heading) };
        car.vel.x += fwd.x * 52 * dt;
        car.vel.y += fwd.y * 52 * dt;
      }
    }
  }

  // 2. Advance projectiles (with gentle SNES homing for KO/Rogue Missiles) and check collisions
  for (let pIdx = combat.projectiles.length - 1; pIdx >= 0; pIdx--) {
    const p = combat.projectiles[pIdx]!;
    guideHomingMissile(p, cars, dt, teamMode);
    p.pos.x += p.vel.x * dt;
    p.pos.y += p.vel.y * dt;
    p.life -= dt;

    let hit = false;
    for (let cIdx = 0; cIdx < cars.length; cIdx++) {
      if (cIdx === p.ownerIndex || areTeammates(p.ownerIndex, cIdx, teamMode)) continue;
      const target = cars[cIdx]!;
      if (target.armor <= 0 || (target.invulnTimer ?? 0) > 0) continue;
      const d = Math.hypot(p.pos.x - target.pos.x, p.pos.y - target.pos.y);
      if (d < PROJECTILE_HIT_RADIUS) {
        const prevArmor = target.armor;
        target.armor -= p.damage;
        hit = true;
        if (p.kind === 'missile') {
          combat.explosions.push({ pos: { x: target.pos.x, y: target.pos.y }, z: target.z, time: 0.7 });
        }
        combat.events.push({ type: 'hit', targetIndex: cIdx, sourceIndex: p.ownerIndex });
        if (prevArmor > 100 && target.armor > 0 && target.armor <= 100) {
          combat.events.push({ type: 'about_to_blow', carIndex: cIdx });
        }
        if (target.armor <= 0) {
          target.respawnTimer = WEAPON.RESPAWN_DELAY;
          combat.explosions.push({ pos: { x: target.pos.x, y: target.pos.y }, z: target.z, time: 1.0 });
          (cars[p.ownerIndex] as any).kills = ((cars[p.ownerIndex] as any).kills ?? 0) + 1;
          cars[p.ownerIndex]!.money = (cars[p.ownerIndex]!.money ?? 0) + 1000; // docs/RESEARCH.md line 500: Destroying a rival with a weapon/mine gives $1,000
          combat.events.push({ type: 'explosion', carIndex: cIdx });
          combat.events.push({
            type: cIdx === 0 ? 'player_destroyed' : 'rival_destroyed',
            carIndex: cIdx,
            sourceIndex: p.ownerIndex,
          });
        }
        break;
      }
    }

    if (hit || p.life <= 0) {
      combat.projectiles.splice(pIdx, 1);
    }
  }

  // 3. Check mines & oil slick drops
  for (let mIdx = combat.mines.length - 1; mIdx >= 0; mIdx--) {
    const m = combat.mines[mIdx]!;
    m.life -= dt;
    const isOil = m.kind === 'oil';
    const triggerRadius = isOil ? 2.1 : MINE_TRIGGER_RADIUS;

    let detonated = false;
    for (let cIdx = 0; cIdx < cars.length; cIdx++) {
      if (cIdx !== m.ownerIndex && areTeammates(m.ownerIndex, cIdx, teamMode)) continue;
      const target = cars[cIdx]!;
      if (target.armor <= 0 || !target.grounded || (target.invulnTimer ?? 0) > 0) continue;
      if (isOil && (target.model === 'battleTrak' || target.model === 'havac')) continue;
      const d = Math.hypot(m.pos.x - target.pos.x, m.pos.y - target.pos.y);
      if (d < triggerRadius) {
        detonated = true;
        if (isOil) {
          target.vel.x *= 0.55;
          target.vel.y *= 0.55;
          target.spinTimer = Math.max(target.spinTimer ?? 0, WEAPON.SLIP_SPIN);
          combat.events.push({ type: 'spin_out', carIndex: cIdx });
          break;
        }
        const prevArmor = target.armor;
        target.armor -= m.damage;
        if (target.armor > 0) {
          target.spinTimer = 0.55;
          combat.events.push({ type: 'spin_out', carIndex: cIdx });
        }
        combat.explosions.push({ pos: { x: m.pos.x, y: m.pos.y }, z: m.z, time: 1.0 });
        combat.events.push({ type: 'hit', targetIndex: cIdx, sourceIndex: m.ownerIndex });
        if (prevArmor > 100 && target.armor > 0 && target.armor <= 100) {
          combat.events.push({ type: 'about_to_blow', carIndex: cIdx });
        }
        if (target.armor <= 0) {
          target.respawnTimer = WEAPON.RESPAWN_DELAY;
          if (cIdx !== m.ownerIndex) {
            (cars[m.ownerIndex] as any).kills = ((cars[m.ownerIndex] as any).kills ?? 0) + 1;
          }
          combat.events.push({ type: 'explosion', carIndex: cIdx });
          combat.events.push({
            type: 'mine_destroyed',
            carIndex: cIdx,
            sourceIndex: m.ownerIndex,
          });
        }
        break;
      }
    }

    if (detonated || m.life <= 0) {
      combat.mines.splice(mIdx, 1);
    }
  }

  // 4. Check floor pickups (SNES-authentic: ONLY money & armor medkits; one-shot per race, NO respawn!)
  for (const pickup of combat.pickups) {
    if (!pickup.active) continue;
    for (let i = 0; i < cars.length; i++) {
      const car = cars[i]!;
      if (car.armor <= 0) continue;
      const d = Math.hypot(pickup.pos.x - car.pos.x, pickup.pos.y - car.pos.y);
      if (d < PICKUP_TRIGGER_RADIUS) {
        pickup.active = false;
        pickup.respawnTime = 0;
        if (pickup.kind === 'money') {
          (car as any).money = ((car as any).money ?? 0) + RACE.MONEY_BONUS;
          combat.events.push({ type: 'pickup_money', carIndex: i });
        } else {
          car.armor = Math.min(car.maxArmor ?? 300, car.armor + 100);
          combat.events.push({ type: 'pickup_armor', carIndex: i });
          combat.events.push({ type: 'powers_up', carIndex: i });
        }
        break;
      }
    }
  }

  // 5. Handle car destruction (including ramming & fall deaths) & Fast Eddie replacement respawn
  for (let i = 0; i < cars.length; i++) {
    const car = cars[i]!;
    if (car.armor <= 0) {
      if (car.respawnTimer <= 0) {
        // Trigger explosion for non-weapon deaths (ramming / falling off track)
        car.respawnTimer = WEAPON.RESPAWN_DELAY;
        car.vel.x = 0;
        car.vel.y = 0;
        combat.explosions.push({ pos: { x: car.pos.x, y: car.pos.y }, z: car.z, time: 1.0 });
        combat.events.push({ type: 'explosion', carIndex: i });
        combat.events.push({ type: i === 0 ? 'player_destroyed' : 'rival_destroyed', carIndex: i });
      } else {
        car.respawnTimer -= dt;
        if (car.respawnTimer <= 0) {
          // Fast Eddie drops a fresh replacement car onto a verified safe centerline sample (never into a gap!)
          const proj = projectOnTrack(track, car.pos, car.trackIndex);
          const safe = findSafeRespawnSample(track, proj.index);
          car.trackIndex = safe.index;
          const smp = safe.sample;
          car.pos.x = smp.pos.x;
          car.pos.y = smp.pos.y;
          car.z = PLATEAU_BASE + smp.z + 5.0;
          car.grounded = false;
          car.wasOverGap = false;
          car.vz = 0;
          car.heading = smp.heading;
          car.vel.x = 0;
          car.vel.y = 0;
          car.armor = car.maxArmor ?? 300;
          car.respawnTimer = 0;
          car.invulnTimer = 1.8;
          car.spinTimer = 0;
        }
      }
    }
  }

  // 6. Update explosion life
  for (let eIdx = combat.explosions.length - 1; eIdx >= 0; eIdx--) {
    combat.explosions[eIdx]!.time -= dt;
    if (combat.explosions[eIdx]!.time <= 0) {
      combat.explosions.splice(eIdx, 1);
    }
  }
}
