import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';

/**
 * Task T014: the 1P minimap of DESIGN.md D8. The race opens with the three second countdown of T013, so stepping
 * 300 times puts the sim in the race phase; the minimap canvas must exist, draw the track grid and the shot is saved
 * for human review.
 */
test('the minimap canvas exists, draws the track grid and saves the hud shot', async ({ page }) => {
  test.setTimeout(180_000);
  const consoleErrors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') consoleErrors.push(m.text());
  });
  page.on('pageerror', (e) => consoleErrors.push(String(e)));

  await page.goto('/');
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 60_000 });

  const before = await page.evaluate(() => window.__game!.snapshot().tick as number);
  await page.evaluate(() => {
    window.__game!.setManual(true);
  });
  await page.evaluate(() => {
    for (let i = 0; i < 300; i += 1) {
      window.__game!.step(1);
    }
  });
  const after = await page.evaluate(() => window.__game!.snapshot().tick as number);
  expect(after - before).toBeGreaterThanOrEqual(300);

  await expect(page.locator('canvas#minimap')).toHaveCount(1);

  const stats = await page.evaluate(() => window.__game!.minimapStats());
  expect(stats.mean, 'the minimap must draw the track grid, not stay empty').toBeGreaterThan(0);
  expect(stats.buckets, 'the minimap must draw more than a flat background').toBeGreaterThan(1);

  mkdirSync('.run/shots', { recursive: true });
  await page.screenshot({ path: '.run/shots/latest-hud.png' });

  const gameErrors = await page.evaluate(() => window.__game!.errors);
  expect([...consoleErrors, ...gameErrors]).toEqual([]);
});
