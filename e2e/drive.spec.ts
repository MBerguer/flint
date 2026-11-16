import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';

/** Player state as returned by `window.__game.snapshot().player` (DESIGN.md D8 / T008). */
interface PlayerSnapshot {
  x: number;
  y: number;
  z: number;
  heading: number;
  speed: number;
}

/**
 * Player car test: manual mode, hold throttle for 180 steps, the car must accelerate and move, and the drive
 * shot is saved for human review (BACKLOG.md T008).
 */
test('drives the player car, accelerates and saves the drive shot', async ({ page }) => {
  test.setTimeout(180_000);
  const consoleErrors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') consoleErrors.push(m.text());
  });
  page.on('pageerror', (e) => consoleErrors.push(String(e)));

  await page.goto('/');
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 60_000 });

  const before = await page.evaluate(() => window.__game!.snapshot().player as PlayerSnapshot);
  await page.evaluate(() => {
    window.__game!.setManual(true);
    window.__game!.setInput(0, { throttle: 1, steer: 0, fire: false, drop: false, boost: false, hardTurn: false });
    // T013: the race opens with a three second countdown where the inputs are ignored, step past it before driving.
    for (let i = 0; i < 600; i += 1) {
      window.__game!.step(1);
      if ((window.__game!.snapshot().race as { phase: string }).phase !== 'countdown') break;
    }
    window.__game!.step(180);
  });
  const after = await page.evaluate(() => window.__game!.snapshot().player as PlayerSnapshot);

  expect(after.speed, 'the player car must accelerate past a crawl').toBeGreaterThan(20);
  expect(Math.hypot(after.x - before.x, after.y - before.y), 'the player car must move more than 40 units').toBeGreaterThan(40);

  mkdirSync('.run/shots', { recursive: true });
  await page.screenshot({ path: '.run/shots/latest-drive.png' });

  const gameErrors = await page.evaluate(() => window.__game!.errors);
  expect([...consoleErrors, ...gameErrors]).toEqual([]);
});
