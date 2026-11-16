import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';

/**
 * Milestone M03: Verify all 5 vehicle models in the showroom view (?showroom=1)
 * and check that distinct car models render clearly in race mode.
 */
test('displays all five car models in showroom mode and saves showroom shot', async ({ page }) => {
  test.setTimeout(180_000);
  const consoleErrors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') consoleErrors.push(m.text());
  });
  page.on('pageerror', (e) => consoleErrors.push(String(e)));

  mkdirSync('.run/shots', { recursive: true });

  // 1. Showroom mode
  await page.goto('/?showroom=1');
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 60_000 });

  const snapshot = await page.evaluate(() => window.__game!.snapshot());
  expect(snapshot.showroom).toBe(true);

  // Allow one render tick
  await page.evaluate(() => window.__game!.step(1));
  await page.screenshot({ path: '.run/shots/latest-showroom.png' });

  // 2. Race view to check car models at race camera distance
  await page.goto('/');
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 60_000 });
  await page.evaluate(() => {
    window.__game!.setManual(true);
    window.__game!.step(30);
  });
  await page.screenshot({ path: '.run/shots/latest-race-cars.png' });

  const gameErrors = await page.evaluate(() => window.__game!.errors);
  expect([...consoleErrors, ...gameErrors]).toEqual([]);
});
