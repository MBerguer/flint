// src/sim/missileHoming.ts - Gentle SNES homing guidance for Air Blade / Battle Trak KO Missiles

import type { CarState } from './car';
import type { Projectile } from './combat';
import { areTeammates, type TeamMode } from './edition2027';

/** Gently steers a KO/Rogue Missile toward the closest live rival within its forward cone (±40°, 44u). */
export function guideHomingMissile(
  p: Projectile,
  cars: CarState[],
  dt: number,
  teamMode: TeamMode,
): void {
  if (p.kind !== 'missile') return;
  const spd = Math.hypot(p.vel.x, p.vel.y);
  if (spd <= 1) return;

  const curAng = Math.atan2(p.vel.y, p.vel.x);
  let bestTarget: CarState | null = null;
  let bestDist = 44;
  for (let cIdx = 0; cIdx < cars.length; cIdx++) {
    if (cIdx === p.ownerIndex || areTeammates(p.ownerIndex, cIdx, teamMode)) continue;
    const cand = cars[cIdx]!;
    if (cand.armor <= 0 || (cand.invulnTimer ?? 0) > 0) continue;
    const dist = Math.hypot(cand.pos.x - p.pos.x, cand.pos.y - p.pos.y);
    if (dist >= bestDist) continue;
    const toAng = Math.atan2(cand.pos.y - p.pos.y, cand.pos.x - p.pos.x);
    const diff = Math.abs(((toAng - curAng + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
    if (diff < 0.72) {
      bestDist = dist;
      bestTarget = cand;
    }
  }
  if (!bestTarget) return;

  const toAng = Math.atan2(bestTarget.pos.y - p.pos.y, bestTarget.pos.x - p.pos.x);
  let delta = ((toAng - curAng + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  const maxTurn = 3.2 * dt;
  delta = Math.max(-maxTurn, Math.min(maxTurn, delta));
  const nextAng = curAng + delta;
  p.vel.x = Math.cos(nextAng) * spd;
  p.vel.y = Math.sin(nextAng) * spd;
}
