import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';

test('captures three Chem VI reference situations matching the SNES benchmark', async ({ page }) => {
  test.setTimeout(180_000);
  const consoleErrors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') consoleErrors.push(m.text());
  });
  page.on('pageerror', (e) => consoleErrors.push(String(e)));

  mkdirSync('.run/shots', { recursive: true });

  // 1. Situation 1: Start grid (latest-ref-start.png)
  await page.goto('/');
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 60_000 });
  await page.evaluate(() => {
    window.__game!.setManual(true);
    window.__game!.step(1);
    window.__game!.pixelStats();
  });
  await page.screenshot({ path: '.run/shots/latest-ref-start.png' });

  // 2. Situation 2: Mid-race action with damaged smoking car, explosion, and mine (latest-ref-action.png)
  await page.evaluate(() => {
    window.__game!.setAutopilot(true);
    // 180 frames of countdown + 45 frames of racing to get cars into side-by-side racing action
    window.__game!.step(225);
    // Damage cars 0 and 1 so they trail heavy billowing grey smoke matching snes-race-hd.webp
    window.__game!.setCarArmor?.(0, 80);
    window.__game!.setCarArmor?.(1, 80);
    // Step frame by frame for particles to billow behind the cars
    for (let i = 0; i < 15; i++) {
      window.__game!.step(1);
    }
    const snap = window.__game!.snapshot() as any;
    const cars = snap.cars;
    const leadCar = cars[0];
    // Fire forward weapon to produce visible muzzle flash at vehicle front
    window.__game!.fireWeapon?.(0);
    // Spawn spiked floating mine with flashing LED beacon ahead on track
    window.__game!.spawnMine?.({ x: leadCar.x + 8, y: -179.5 }, leadCar.z);
    // Trigger dynamic combat explosion in frame on open track
    window.__game!.triggerExplosion?.({ x: leadCar.x + 3.8, y: -181.2 }, leadCar.z);
    // Advance 4 frames for the explosion core, shockwave ring, and tumbling debris to expand
    for (let i = 0; i < 4; i++) {
      window.__game!.step(1);
    }
    window.__game!.pixelStats();
  });
  await page.screenshot({ path: '.run/shots/latest-ref-action.png' });

  // Verify readable combat: hood paint remains clearly visible while smoking
  const [carHood] = await page.evaluate(() => {
    const g = window.__game!;
    const snap = g.snapshot() as any;
    const c0 = snap.cars[0];
    return g.probe([
      {
        x: c0.x + Math.cos(c0.heading) * 1.3,
        y: c0.y + Math.sin(c0.heading) * 1.3,
        z: c0.z + 1.5,
      },
    ]);
  });
  expect(carHood!.onScreen).toBe(true);
  expect(carHood!.r, 'car 0 hood must read red paint even while smoking').toBeGreaterThan(carHood!.g + 30);

  // Verify position labels never overlap on screen
  const labelBoxes = await page.evaluate(() => {
    return window.__game!.getPositionLabelBoxes?.() ?? [];
  });
  expect(labelBoxes.length).toBe(4);
  for (let i = 0; i < labelBoxes.length; i++) {
    for (let j = i + 1; j < labelBoxes.length; j++) {
      const a = labelBoxes[i]!.box;
      const b = labelBoxes[j]!.box;
      const intersect = a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
      expect(intersect, `labels for cars ${i} and ${j} must not intersect`).toBe(false);
    }
  }

  // 3. Situation 3: 2P vertical split-screen with dual HUDs and dual minimaps (latest-ref-2p.png)
  await page.goto('/?split=1');
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 60_000 });
  await page.evaluate(() => {
    window.__game!.setManual(true);
    window.__game!.step(2);
    window.__game!.pixelStats();
  });

  // Verify both minimaps exist and are visible
  const minimap1 = page.locator('#minimap');
  const minimap2 = page.locator('#minimap-p1');
  await expect(minimap1).toBeVisible();
  await expect(minimap2).toBeVisible();

  // Verify both HUDs exist and are visible
  const hud1 = page.locator('#snes-hud');
  const hud2 = page.locator('#snes-hud-p1');
  await expect(hud1).toBeVisible();
  await expect(hud2).toBeVisible();

  await page.screenshot({ path: '.run/shots/latest-ref-2p.png' });

  const gameErrors = await page.evaluate(() => window.__game!.errors);
  expect([...consoleErrors, ...gameErrors]).toEqual([]);
});
