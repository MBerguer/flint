import { expect, test } from '@playwright/test';

/** Guards the probe() debug hook itself: the player's red car must read as red, the ground beside it must not. */
test('probe reads the colour at sim-world points', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 20_000 });
  const [car, far] = await page.evaluate(() => {
    const g = window.__game!;
    g.setManual(true);
    g.step(1);
    const p = g.snapshot().player as { x: number; y: number; z: number; heading: number };
    return g.probe([
      // the painted hood of the monster truck: 1.3 ahead of centre, on top of the body tub
      { x: p.x + Math.cos(p.heading) * 1.3, y: p.y + Math.sin(p.heading) * 1.3, z: p.z + 1.5 },
      { x: p.x + 40, y: p.y + 40, z: 0 },
    ]);
  });
  expect(car!.onScreen).toBe(true);
  expect(car!.r, 'player car should read red').toBeGreaterThan(car!.g + 40);
  expect(far!.r - far!.g, 'ground beside the car should not read as the car').toBeLessThan(car!.r - car!.g);
});
