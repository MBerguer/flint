/**
 * Tunable starting numbers from docs/DESIGN.md sections 5 (driving), 6 (race) and 7 (weapons and damage).
 * Every gameplay tunable starts here; later tasks layer skills, upgrades and per-race drift on top.
 */

/**
 * Plateau heights above the ground plane (DESIGN.md D4.4): every road tile sits on a block of this height, one
 * plateau level being 0.25 TILE.
 */
/** Ground height of the level-0 plateau top, world units above the ground plane; cars spawn here. */
export const PLATEAU_BASE = 14;
/** Height of one plateau level, a level being 0.25 TILE, in world units. */
export const PLATEAU_STEP = 6;

/** DRIVE: driving model starting values (DESIGN.md D5.2). */
export const DRIVE = {
  /** Base throttle acceleration along the heading, u/s^2. */
  ACCEL: 26,
  /** Base top speed, u/s. */
  VMAX: 38,
  /** Brake deceleration, u/s^2. */
  BRAKE: 40,
  /** Drag and rolling resistance coefficient, u/s. */
  DRAG: 0.5,
  /** Steering turn rate, rad/s (snappy 1993 RRR arcade bite). */
  TURN_RATE: 3.8,
  /** Turn rate above 70% of vmax, rad/s. */
  TURN_RATE_HIGH_SPEED: 3.1,
  /** Hard turn doubles the turn rate. */
  HARD_TURN_MULT: 1.75,
  /** Hard turn costs this fraction of speed against a normal turn. */
  HARD_TURN_COST: 0.15,
  /** Lateral grip on asphalt, 1/s. */
  GRIP: 10.5,
  /** Surface grip multiplier on asphalt. */
  GRIP_ASPHALT: 1,
  /** Surface grip multiplier on mud. */
  GRIP_MUD: 0.6,
  /** Surface grip multiplier on ice. */
  GRIP_ICE: 0.25,
  /** Surface grip multiplier on stone. */
  GRIP_STONE: 0.9,
  /** Acceleration skill +1 adds this multiplier to accel. */
  SKILL_ACCEL: 1.12,
  /** Top speed skill +1 adds this multiplier to vmax. */
  SKILL_VMAX: 1.08,
  /** Cornering skill +1 adds this multiplier to grip. */
  SKILL_CORNERING_GRIP: 1.15,
  /** Cornering skill +1 adds this multiplier to the turn rate. */
  SKILL_CORNERING_TURN: 1.08,
  /** Jumping skill +1 adds this multiplier to the landing bounce. */
  SKILL_JUMP_BOUNCE: 0.6,
  /** Jumping skill +1 adds this multiplier to the landing speed loss. */
  SKILL_JUMP_LAND: 0.7,
  /** Engine level adds this multiplier to accel per level. */
  ENGINE_ACCEL: 1.1,
  /** Engine level adds this multiplier to vmax per level. */
  ENGINE_VMAX: 1.07,
  /** Engine level adds this multiplier to grip per level. */
  ENGINE_GRIP: 0.95,
  /** Tire level adds this multiplier to grip per level. */
  TIRE_GRIP: 1.12,
  /** Shock level adds this multiplier to the landing bounce per level. */
  SHOCK_BOUNCE: 0.8,
  /** Dirt Devil top speed multiplier. */
  DIRT_DEVIL_VMAX: 0.88,
  /** Dirt Devil grip multiplier. */
  DIRT_DEVIL_GRIP: 1.1,
  /** Marauder top speed multiplier. */
  MARAUDER_VMAX: 0.95,
  /** Marauder grip multiplier. */
  MARAUDER_GRIP: 0.95,
  /** Air Blade top speed multiplier. */
  AIR_BLADE_VMAX: 1.12,
  /** Battle Trak top speed multiplier. */
  BATTLE_TRRAK_VMAX: 1.15,
  /** Battle Trak grip multiplier. */
  BATTLE_TRRAK_GRIP: 1.6,
  /** Havac top speed multiplier. */
  HAVAC_VMAX: 1.25,
};

/** JUMP: height, slopes and jump starting values (DESIGN.md D5.3). */
export const JUMP = {
  /** Gravity, u/s^2. */
  GRAVITY: 30,
  /** Slope crest speed that launches the car, u/s. */
  CREST_LAUNCH: 20,
  /** Jump jet vertical speed, u/s (tuned so Jump Jets cleanly clear 0.84-tile gaps even from moderate speed). */
  JET_VY: 13.5,
  /** Nitro duration, s. */
  NITRO_DURATION: 1.2,
  /** Nitro acceleration multiplier. */
  NITRO_ACCEL_MULT: 2.5,
  /** Nitro top speed multiplier. */
  NITRO_VMAX_MULT: 1.35,
};

/** COLLIDE: rail and car-to-car collision starting values (DESIGN.md D5.4). */
export const COLLIDE = {
  /** Rail restitution. */
  RAIL_RESTITUTION: 0.3,
  /** Rail speed-loss fraction. */
  RAIL_SPEED_LOSS: 0.25,
  /** Rail impact damage threshold, u/s. */
  RAIL_IMPACT_DAMAGE: 25,
  /** Car-to-car collider radius. */
  CAR_RADIUS: 1.4,
  /** Car-to-car impulse restitution. */
  CAR_RESTITUTION: 0.4,
};

/** RACE: race rules and respawn starting values (DESIGN.md D6, falling respawn per D4.4). */
export const RACE = {
  /** Laps per race. */
  LAPS: 4,
  /** Countdown duration, s. */
  COUNTDOWN: 3,
  /** Falling respawn delay, s. */
  FALL_RESPAWN_DELAY: 1.5,
  /** Wrong-way detection threshold: seconds of backwards centerline motion before the flag latches. */
  WRONG_WAY_TIME: 1,
  /** Kill bonus, $. */
  KILL_BONUS: 1000,
  /** Money pickup bonus, $. */
  MONEY_BONUS: 1000,
  /** Lapping bonus, $. */
  LAPPING_BONUS: 5000,
};

/** WEAPON: weapons and damage starting values (DESIGN.md D7). */
export const WEAPON = {
  /** Armor spheres on a new car. */
  ARMOR: 3,
  /** Forward weapon charges on a new car. */
  CHARGE: 1,
  /** Hit points per armor sphere. */
  ARMOR_HP: 100,
  /** Plasma rifle projectile speed, u/s. */
  PLASMA_SPEED: 70,
  /** Plasma rifle damage, hp. */
  PLASMA_DMG: 40,
  /** Rogue missile projectile speed, u/s. */
  MISSILE_SPEED: 60,
  /** Rogue missile damage, hp. */
  MISSILE_DMG: 120,
  /** Sundog beam projectile speed, u/s. */
  SUNDOG_SPEED: 35,
  /** Sundog beam damage, hp. */
  SUNDOG_DMG: 50,
  /** Slip sauce spin duration, s. */
  SLIP_SPIN: 0.8,
  /** Bear claw mine damage, hp. */
  BEAR_CLAW_DMG: 90,
  /** Scatter pack mine count. */
  SCATTER_COUNT: 3,
  /** Scatter pack mine damage, hp. */
  SCATTER_DMG: 50,
  /** Scatter pack duration, s. */
  SCATTER_DURATION: 8,
  /** Destroyed car respawn delay, s. */
  RESPAWN_DELAY: 2,
};
