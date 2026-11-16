import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';

test('loads the new mojave desert track with olive road, oil puddles, and battle trak', async ({ page }) => {
  test.setTimeout(180_000);
  const consoleErrors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') consoleErrors.push(m.text());
  });
  page.on('pageerror', (e) => consoleErrors.push(String(e)));

  await page.goto('/?planet=mojave');
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 60_000 });

  const snap = (await page.evaluate(() => window.__game!.snapshot())) as any;
  expect(snap.planet).toBe('newMojave');
  expect(snap.combat.hazards).toBeGreaterThan(0);

  mkdirSync('.run/shots', { recursive: true });
  await page.screenshot({ path: '.run/shots/latest-mojave.png' });

  // Drive with autopilot for 300 steps and capture in-action screenshots
  await page.evaluate(() => {
    window.__game!.setManual(true);
    window.__game!.setAutopilot(true);
    for (let i = 0; i < 300; i++) {
      window.__game!.step(1);
    }
  });

  await page.screenshot({ path: '.run/shots/latest-mojave-race.png' });

  const gameErrors = await page.evaluate(() => window.__game!.errors);
  expect([...consoleErrors, ...gameErrors]).toEqual([]);
});
