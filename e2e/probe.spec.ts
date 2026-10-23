import { expect, test } from '@playwright/test';

/** Guards the probe() debug hook itself: the player's red car must read as red, the ground beside it must not. */
test('probe reads the colour at sim-world points', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 20_000 });
  const [car, far] = await page.evaluate(() => {
    const g = window.__game!;
    g.setManual(true);
    g.step(1);
    const p = g.snapshot().player as { x: number; y: number; z: number };
    return g.probe([
      { x: p.x, y: p.y, z: p.z + 0.4 },
      { x: p.x + 40, y: p.y + 40, z: 0 },
    ]);
  });
  expect(car!.onScreen).toBe(true);
  expect(car!.r, 'player car should read red').toBeGreaterThan(car!.g + 40);
  expect(far!.r - far!.g, 'ground beside the car should not read as the car').toBeLessThan(car!.r - car!.g);
});
