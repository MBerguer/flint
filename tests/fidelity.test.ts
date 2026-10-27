// tests/fidelity.test.ts - Verifies game data fidelity against docs/RESEARCH.md
import { describe, expect, it } from 'vitest';
import {
  DRIVERS,
  TWIN_OPPONENTS,
  PLANET_BOSSES,
  CAR_CATALOG,
  STARTING_MONEY,
  STARTING_ARMAMENT_CHARGES,
  MAX_ARMAMENT_CHARGES,
  ARMAMENTS,
  PARTS_UPGRADES,
  getArmorSpheres,
  FINISHING_POINTS,
  FINISHING_PRIZES,
  IN_RACE_BONUSES,
  PLANET_ORDER,
  PLANET_POINTS_NEEDED,
  PLANET_RACES_COUNT,
  PLANET_TRACK_COUNTS,
  DIFFICULTY_MAX_PLANET,
  createChampionship,
} from '../src/sim/championship';
import { computeCarPhysics } from '../src/sim/stats';
import { createCar, stepCar, carSpeed } from '../src/sim/car';
import { buildTrack, type TrackDef } from '../src/sim/track';
import { SIM_DT } from '../src/core/loop';

const STRAIGHT_TRACK = buildTrack({
  id: 'straight_test',
  name: 'Straight Test',
  width: 2,
  pieces: [{ kind: 'straight', len: 100 }],
} as TrackDef);

describe('game data fidelity against docs/RESEARCH.md', () => {
  it('3.1 Playable drivers match docs/RESEARCH.md lines 365-374', () => {
    expect(DRIVERS.length).toBe(7);

    // docs/RESEARCH.md line 367: Snake Sanders | Terra | Accel +1 | Top Speed +1
    const snake = DRIVERS.find((d) => d.id === 'snake')!;
    expect(snake.name).toBe('Snake Sanders'); // line 367
    expect(snake.planet).toBe('Terra'); // line 367
    expect(snake.skills.accel).toBe(1); // line 367
    expect(snake.skills.topSpeed).toBe(1); // line 367
    expect(snake.skills.cornering).toBe(0); // line 367
    expect(snake.skills.jumping).toBe(0); // line 367

    // docs/RESEARCH.md line 368: Cyberhawk | Serpentis | Accel +1 | Jumping +1
    const cyberhawk = DRIVERS.find((d) => d.id === 'cyberhawk')!;
    expect(cyberhawk.name).toBe('Cyberhawk'); // line 368
    expect(cyberhawk.planet).toBe('Serpentis'); // line 368
    expect(cyberhawk.skills.accel).toBe(1); // line 368
    expect(cyberhawk.skills.topSpeed).toBe(0); // line 368
    expect(cyberhawk.skills.cornering).toBe(0); // line 368
    expect(cyberhawk.skills.jumping).toBe(1); // line 368

    // docs/RESEARCH.md line 369: Ivanzypher | Fleagull | Top Speed +1 | Jumping +1
    const ivanzypher = DRIVERS.find((d) => d.id === 'ivanzypher')!;
    expect(ivanzypher.name).toBe('Ivanzypher'); // line 369
    expect(ivanzypher.planet).toBe('Fleagull'); // line 369
    expect(ivanzypher.skills.accel).toBe(0); // line 369
    expect(ivanzypher.skills.topSpeed).toBe(1); // line 369
    expect(ivanzypher.skills.cornering).toBe(0); // line 369
    expect(ivanzypher.skills.jumping).toBe(1); // line 369

    // docs/RESEARCH.md line 370: Katarina Lyons | Panteros V | Cornering +1 | Jumping +1
    const katarina = DRIVERS.find((d) => d.id === 'katarina')!;
    expect(katarina.name).toBe('Katarina Lyons'); // line 370
    expect(katarina.planet).toBe('Panteros V'); // line 370
    expect(katarina.skills.accel).toBe(0); // line 370
    expect(katarina.skills.topSpeed).toBe(0); // line 370
    expect(katarina.skills.cornering).toBe(1); // line 370
    expect(katarina.skills.jumping).toBe(1); // line 370

    // docs/RESEARCH.md line 371: Jake Badlands | Xeno Prime | Accel +1 | Cornering +1
    const jake = DRIVERS.find((d) => d.id === 'jake')!;
    expect(jake.name).toBe('Jake Badlands'); // line 371
    expect(jake.planet).toBe('Xeno Prime'); // line 371
    expect(jake.skills.accel).toBe(1); // line 371
    expect(jake.skills.topSpeed).toBe(0); // line 371
    expect(jake.skills.cornering).toBe(1); // line 371
    expect(jake.skills.jumping).toBe(0); // line 371

    // docs/RESEARCH.md line 372: Tarquinn | Aurora | Top Speed +1 | Cornering +1
    const tarquinn = DRIVERS.find((d) => d.id === 'tarquinn')!;
    expect(tarquinn.name).toBe('Tarquinn'); // line 372
    expect(tarquinn.planet).toBe('Aurora'); // line 372
    expect(tarquinn.skills.accel).toBe(0); // line 372
    expect(tarquinn.skills.topSpeed).toBe(1); // line 372
    expect(tarquinn.skills.cornering).toBe(1); // line 372
    expect(tarquinn.skills.jumping).toBe(0); // line 372

    // docs/RESEARCH.md line 373: Olaf (secret) | Valhalla | +1 on all four skills
    const olaf = DRIVERS.find((d) => d.id === 'olaf')!;
    expect(olaf.name).toBe('Olaf'); // line 373
    expect(olaf.planet).toBe('Valhalla'); // line 373
    expect(olaf.skills.accel).toBe(1); // line 373
    expect(olaf.skills.topSpeed).toBe(1); // line 373
    expect(olaf.skills.cornering).toBe(1); // line 373
    expect(olaf.skills.jumping).toBe(1); // line 373
  });

  it('3.2 AI opponents & 1.2 local bosses match docs/RESEARCH.md lines 27-35 & 390-395', () => {
    // docs/RESEARCH.md line 392: Rip | grey car (0x8f9297)
    expect(TWIN_OPPONENTS.rip.name).toBe('Rip'); // line 392
    expect(TWIN_OPPONENTS.rip.carColor).toBe(0x8f9297); // line 392

    // docs/RESEARCH.md line 393: Shred | brown car (0x7a4a21)
    expect(TWIN_OPPONENTS.shred.name).toBe('Shred'); // line 393
    expect(TWIN_OPPONENTS.shred.carColor).toBe(0x7a4a21); // line 393

    // Local bosses per planet (lines 27-35 & line 394: car painted deep purple 0x6a2d8f)
    expect(PLANET_BOSSES.chem6.name).toBe('Viper MacKay'); // line 29
    expect(PLANET_BOSSES.chem6.carModel).toBe('marauder'); // line 29
    expect(PLANET_BOSSES.chem6.carColor).toBe(0x6a2d8f); // line 394

    expect(PLANET_BOSSES.drakonis.name).toBe('Grinder X19'); // line 30
    expect(PLANET_BOSSES.drakonis.carModel).toBe('airBlade'); // line 30
    expect(PLANET_BOSSES.drakonis.carColor).toBe(0x6a2d8f); // line 394

    expect(PLANET_BOSSES.bogmire.name).toBe('Ragewortt'); // line 31
    expect(PLANET_BOSSES.bogmire.carModel).toBe('battleTrak'); // line 31
    expect(PLANET_BOSSES.bogmire.carColor).toBe(0x6a2d8f); // line 394

    expect(PLANET_BOSSES.newMojave.name).toBe('Roadkill Kelly'); // line 32
    expect(PLANET_BOSSES.newMojave.carModel).toBe('battleTrak'); // line 32
    expect(PLANET_BOSSES.newMojave.carColor).toBe(0x6a2d8f); // line 394

    expect(PLANET_BOSSES.nho.name).toBe('Butcher Icebone'); // line 33
    expect(PLANET_BOSSES.nho.carModel).toBe('havac'); // line 33
    expect(PLANET_BOSSES.nho.carColor).toBe(0x6a2d8f); // line 394

    expect(PLANET_BOSSES.inferno.name).toBe('J.B. Slash'); // line 34
    expect(PLANET_BOSSES.inferno.carModel).toBe('havac'); // line 34
    expect(PLANET_BOSSES.inferno.carColor).toBe(0x6a2d8f); // line 394
  });

  it('4.1 Cars and availability match docs/RESEARCH.md lines 423-442', () => {
    expect(STARTING_MONEY).toBe(20000); // line 442
    expect(STARTING_ARMAMENT_CHARGES).toBe(1); // line 421
    expect(MAX_ARMAMENT_CHARGES).toBe(7); // line 449

    const dirtDevil = CAR_CATALOG.find((c) => c.id === 'dirtDevil')!;
    expect(dirtDevil.price).toBe(18000); // line 425
    expect(dirtDevil.forwardWeapon).toBe('VK Plasma Rifle'); // line 425
    expect(dirtDevil.dropWeapon).toBe("BF's Slip Sauce"); // line 425
    expect(dirtDevil.boost).toBe('Locust Jump Jets'); // line 425
    expect(dirtDevil.soldOn).toEqual(['chem6', 'drakonis']); // line 425
    expect(dirtDevil.tiresUpgradable).toBe(true); // line 425
    expect(dirtDevil.shocksUpgradable).toBe(true); // line 425

    const marauder = CAR_CATALOG.find((c) => c.id === 'marauder')!;
    expect(marauder.price).toBe(18000); // line 426
    expect(marauder.forwardWeapon).toBe('VK Plasma Rifle'); // line 426
    expect(marauder.dropWeapon).toBe("BF's Slip Sauce"); // line 426
    expect(marauder.boost).toBe('Locust Jump Jets'); // line 426
    expect(marauder.soldOn).toEqual(['chem6', 'drakonis', 'bogmire', 'newMojave']); // line 426
    expect(marauder.tiresUpgradable).toBe(true); // line 426
    expect(marauder.shocksUpgradable).toBe(true); // line 426

    const airBlade = CAR_CATALOG.find((c) => c.id === 'airBlade')!;
    expect(airBlade.price).toBe(70000); // line 427
    expect(airBlade.forwardWeapon).toBe('Rogue Missile'); // line 427
    expect(airBlade.dropWeapon).toBe('Bear Claw Mine'); // line 427
    expect(airBlade.boost).toBe('Lightning Nitro'); // line 427
    expect(airBlade.soldOn).toEqual(['chem6', 'drakonis', 'newMojave', 'nho', 'inferno']); // line 427
    expect(airBlade.tiresUpgradable).toBe(true); // line 427
    expect(airBlade.shocksUpgradable).toBe(true); // line 427

    const battleTrak = CAR_CATALOG.find((c) => c.id === 'battleTrak')!;
    expect(battleTrak.price).toBe(110000); // line 428
    expect(battleTrak.forwardWeapon).toBe('Rogue Missile'); // line 428
    expect(battleTrak.dropWeapon).toBe('KO Scatter Pack'); // line 428
    expect(battleTrak.boost).toBe('Lightning Nitro'); // line 428
    expect(battleTrak.soldOn).toEqual(['bogmire', 'newMojave', 'nho', 'inferno']); // line 428
    expect(battleTrak.tiresUpgradable).toBe(false); // line 428: treads
    expect(battleTrak.shocksUpgradable).toBe(true); // line 428

    const havac = CAR_CATALOG.find((c) => c.id === 'havac')!;
    expect(havac.price).toBe(130000); // line 429
    expect(havac.forwardWeapon).toBe('Sundog Beam'); // line 429
    expect(havac.dropWeapon).toBe('KO Scatter Pack'); // line 429
    expect(havac.boost).toBe('Lightning Nitro'); // line 429
    expect(havac.soldOn).toEqual(['nho', 'inferno']); // line 429
    expect(havac.tiresUpgradable).toBe(false); // line 429: hovers
    expect(havac.shocksUpgradable).toBe(false); // line 429: hovers
  });

  it('4.2 Armaments and prices match docs/RESEARCH.md lines 451-460', () => {
    // VK Plasma Rifle | Forward | $14,000 | Dirt Devil, Marauder
    expect(ARMAMENTS.vkPlasmaRifle.slot).toBe('forward'); // line 453
    expect(ARMAMENTS.vkPlasmaRifle.pricePerCharge).toBe(14000); // line 453
    expect(ARMAMENTS.vkPlasmaRifle.cars).toEqual(['dirtDevil', 'marauder']); // line 453

    // Rogue Missile | Forward | $20,000 | Air Blade, Battle Trak
    expect(ARMAMENTS.rogueMissile.slot).toBe('forward'); // line 454
    expect(ARMAMENTS.rogueMissile.pricePerCharge).toBe(20000); // line 454
    expect(ARMAMENTS.rogueMissile.cars).toEqual(['airBlade', 'battleTrak']); // line 454

    // Sundog Beam | Forward | $20,000 | Havac
    expect(ARMAMENTS.sundogBeam.slot).toBe('forward'); // line 455
    expect(ARMAMENTS.sundogBeam.pricePerCharge).toBe(20000); // line 455
    expect(ARMAMENTS.sundogBeam.cars).toEqual(['havac']); // line 455

    // BF's Slip Sauce | Drop | $20,000 | Dirt Devil, Marauder
    expect(ARMAMENTS.slipSauce.slot).toBe('drop'); // line 456
    expect(ARMAMENTS.slipSauce.pricePerCharge).toBe(20000); // line 456
    expect(ARMAMENTS.slipSauce.cars).toEqual(['dirtDevil', 'marauder']); // line 456

    // Bear Claw Mine | Drop | $20,000 | Air Blade
    expect(ARMAMENTS.bearClawMine.slot).toBe('drop'); // line 457
    expect(ARMAMENTS.bearClawMine.pricePerCharge).toBe(20000); // line 457
    expect(ARMAMENTS.bearClawMine.cars).toEqual(['airBlade']); // line 457

    // KO Scatter Pack | Drop | $24,000 | Battle Trak, Havac
    expect(ARMAMENTS.koScatterPack.slot).toBe('drop'); // line 458
    expect(ARMAMENTS.koScatterPack.pricePerCharge).toBe(24000); // line 458
    expect(ARMAMENTS.koScatterPack.cars).toEqual(['battleTrak', 'havac']); // line 458

    // Locust Jump Jets | Boost | $6,000 | Dirt Devil, Marauder
    expect(ARMAMENTS.locustJumpJets.slot).toBe('boost'); // line 459
    expect(ARMAMENTS.locustJumpJets.pricePerCharge).toBe(6000); // line 459
    expect(ARMAMENTS.locustJumpJets.cars).toEqual(['dirtDevil', 'marauder']); // line 459

    // Lightning Nitro | Boost | $24,000 | Air Blade, Battle Trak, Havac
    expect(ARMAMENTS.lightningNitro.slot).toBe('boost'); // line 460
    expect(ARMAMENTS.lightningNitro.pricePerCharge).toBe(24000); // line 460
    expect(ARMAMENTS.lightningNitro.cars).toEqual(['airBlade', 'battleTrak', 'havac']); // line 460
  });

  it('4.3 Equipment parts upgrades match docs/RESEARCH.md lines 468-478', () => {
    // Engine levels (line 470)
    expect(PARTS_UPGRADES.engine[0].name).toBe('Cobra Mark VII'); // line 470
    expect(PARTS_UPGRADES.engine[0].price).toBe(0); // line 470
    expect(PARTS_UPGRADES.engine[1].name).toBe('War Hammer'); // line 470
    expect(PARTS_UPGRADES.engine[1].price).toBe(40000); // line 470
    expect(PARTS_UPGRADES.engine[2].name).toBe('Super Charger'); // line 470
    expect(PARTS_UPGRADES.engine[2].price).toBe(70000); // line 470
    expect(PARTS_UPGRADES.engine[3].name).toBe('Atlas Power Boss'); // line 470
    expect(PARTS_UPGRADES.engine[3].price).toBe(110000); // line 470

    // Armor levels (line 471)
    expect(PARTS_UPGRADES.armor[0].name).toBe('Defender'); // line 471
    expect(PARTS_UPGRADES.armor[0].price).toBe(0); // line 471
    expect(PARTS_UPGRADES.armor[1].name).toBe('Rhino Skin'); // line 471
    expect(PARTS_UPGRADES.armor[1].price).toBe(24000); // line 471
    expect(PARTS_UPGRADES.armor[2].name).toBe('Saber Tooth'); // line 471
    expect(PARTS_UPGRADES.armor[2].price).toBe(48000); // line 471
    expect(PARTS_UPGRADES.armor[3].name).toBe('Atlas Powerplate'); // line 471
    expect(PARTS_UPGRADES.armor[3].price).toBe(64000); // line 471

    // Shocks levels (line 472)
    expect(PARTS_UPGRADES.shocks[0].name).toBe('Grasshoppers'); // line 472
    expect(PARTS_UPGRADES.shocks[0].price).toBe(0); // line 472
    expect(PARTS_UPGRADES.shocks[1].name).toBe('Hydrosprings'); // line 472
    expect(PARTS_UPGRADES.shocks[1].price).toBe(20000); // line 472
    expect(PARTS_UPGRADES.shocks[2].name).toBe('Hydro Twinpacks'); // line 472
    expect(PARTS_UPGRADES.shocks[2].price).toBe(40000); // line 472
    expect(PARTS_UPGRADES.shocks[3].name).toBe('Atlas Power Lifts'); // line 472
    expect(PARTS_UPGRADES.shocks[3].price).toBe(60000); // line 472

    // Tires levels (line 473)
    expect(PARTS_UPGRADES.tires[0].name).toBe('Track Masters'); // line 473
    expect(PARTS_UPGRADES.tires[0].price).toBe(0); // line 473
    expect(PARTS_UPGRADES.tires[1].name).toBe('Road Warriors'); // line 473
    expect(PARTS_UPGRADES.tires[1].price).toBe(30000); // line 473
    expect(PARTS_UPGRADES.tires[2].name).toBe('Super Mudwhumpers'); // line 473
    expect(PARTS_UPGRADES.tires[2].price).toBe(50000); // line 473
    expect(PARTS_UPGRADES.tires[3].name).toBe('Atlas Power Claws'); // line 473
    expect(PARTS_UPGRADES.tires[3].price).toBe(70000); // line 473

    // Armor spheres (line 478: stock 3, +1 per level: 3, 4, 5, 6)
    expect(getArmorSpheres(0)).toBe(3); // line 478
    expect(getArmorSpheres(1)).toBe(4); // line 478
    expect(getArmorSpheres(2)).toBe(5); // line 478
    expect(getArmorSpheres(3)).toBe(6); // line 478
  });

  it('1.4 Points and prize money match docs/RESEARCH.md lines 56-72', () => {
    // 1st: 400 pts, $10,000 (line 58)
    expect(FINISHING_POINTS[0]).toBe(400); // line 58
    expect(FINISHING_PRIZES[0]).toBe(10000); // line 58

    // 2nd: 200 pts, $7,000 (line 59)
    expect(FINISHING_POINTS[1]).toBe(200); // line 59
    expect(FINISHING_PRIZES[1]).toBe(7000); // line 59

    // 3rd: 100 pts, $4,000 (line 60)
    expect(FINISHING_POINTS[2]).toBe(100); // line 60
    expect(FINISHING_PRIZES[2]).toBe(4000); // line 60

    // 4th: 0 pts, $0 (line 61)
    expect(FINISHING_POINTS[3]).toBe(0); // line 61
    expect(FINISHING_PRIZES[3]).toBe(0); // line 61

    // In-race bonuses (lines 67-72)
    expect(IN_RACE_BONUSES.moneyPickup).toBe(1000); // line 69
    expect(IN_RACE_BONUSES.attackBonus).toBe(1000); // line 70
    expect(IN_RACE_BONUSES.lappingBonus).toBe(5000); // line 71
  });

  it('1.2 Planets and season progression match docs/RESEARCH.md lines 27-35 & 82-87', () => {
    expect(PLANET_ORDER).toEqual(['chem6', 'drakonis', 'bogmire', 'newMojave', 'nho', 'inferno']);

    // Chem VI (line 29)
    expect(PLANET_RACES_COUNT.chem6).toBe(8); // line 29
    expect(PLANET_POINTS_NEEDED.chem6).toBe(1600); // line 29
    expect(PLANET_TRACK_COUNTS.chem6).toBe(4); // line 29

    // Drakonis (line 30)
    expect(PLANET_RACES_COUNT.drakonis).toBe(10); // line 30
    expect(PLANET_POINTS_NEEDED.drakonis).toBe(2000); // line 30
    expect(PLANET_TRACK_COUNTS.drakonis).toBe(5); // line 30

    // Bogmire (line 31)
    expect(PLANET_RACES_COUNT.bogmire).toBe(12); // line 31
    expect(PLANET_POINTS_NEEDED.bogmire).toBe(2900); // line 31
    expect(PLANET_TRACK_COUNTS.bogmire).toBe(6); // line 31

    // New Mojave (line 32)
    expect(PLANET_RACES_COUNT.newMojave).toBe(14); // line 32
    expect(PLANET_POINTS_NEEDED.newMojave).toBe(3200); // line 32
    expect(PLANET_TRACK_COUNTS.newMojave).toBe(7); // line 32

    // Nho (line 33)
    expect(PLANET_RACES_COUNT.nho).toBe(14); // line 33
    expect(PLANET_POINTS_NEEDED.nho).toBe(3200); // line 33
    expect(PLANET_TRACK_COUNTS.nho).toBe(7); // line 33

    // Inferno (line 34)
    expect(PLANET_RACES_COUNT.inferno).toBe(14); // line 34
    expect(PLANET_POINTS_NEEDED.inferno).toBe(3200); // line 34
    expect(PLANET_TRACK_COUNTS.inferno).toBe(7); // line 34

    // Difficulty limits (lines 82-87)
    expect(DIFFICULTY_MAX_PLANET.rookie).toBe('bogmire'); // line 84
    expect(DIFFICULTY_MAX_PLANET.veteran).toBe('nho'); // line 85
    expect(DIFFICULTY_MAX_PLANET.warrior).toBe('inferno'); // line 86
  });

  it('driver skills change the car physics via src/sim/stats.ts', () => {
    const snake = DRIVERS.find((d) => d.id === 'snake')!;
    const tarquinn = DRIVERS.find((d) => d.id === 'tarquinn')!;
    const katarina = DRIVERS.find((d) => d.id === 'katarina')!;

    const snakePhysics = computeCarPhysics(snake.skills);
    const tarquinnPhysics = computeCarPhysics(tarquinn.skills);
    const katarinaPhysics = computeCarPhysics(katarina.skills);

    // Snake (+1 Accel, +1 Top Speed) accelerates faster than Tarquinn (0 Accel)
    expect(snakePhysics.accel).toBeGreaterThan(tarquinnPhysics.accel);

    // Tarquinn (+1 Cornering) turns tighter than Snake (0 Cornering)
    expect(tarquinnPhysics.turnRate).toBeGreaterThan(snakePhysics.turnRate);
    expect(tarquinnPhysics.turnRateHigh).toBeGreaterThan(snakePhysics.turnRateHigh);

    // Katarina (+1 Jumping) has higher landing speed retention than Snake (0 Jumping)
    expect(katarinaPhysics.landingSpeedRetention).toBeGreaterThan(snakePhysics.landingSpeedRetention);

    // Physics in actual simulation: test car driven by Snake vs Tarquinn
    const carSnake = createCar({ pos: { x: 0, y: 0 }, z: 6, heading: 0 }, 'dirtDevil', snakePhysics);
    const carTarquinn = createCar({ pos: { x: 0, y: 0 }, z: 6, heading: 0 }, 'dirtDevil', tarquinnPhysics);

    const fullThrottle = { throttle: 1, steer: 0, fire: false, drop: false, boost: false, hardTurn: false };

    for (let i = 0; i < 60; i++) {
      stepCar(carSnake, fullThrottle, STRAIGHT_TRACK, SIM_DT);
      stepCar(carTarquinn, fullThrottle, STRAIGHT_TRACK, SIM_DT);
    }

    // Snake with +1 Accel skill reaches higher speed over the first 60 ticks
    expect(carSpeed(carSnake)).toBeGreaterThan(carSpeed(carTarquinn));
  });
});
