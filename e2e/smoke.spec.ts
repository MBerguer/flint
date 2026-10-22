import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';

/**
 * Boot smoke test. It fails when the game throws, renders a black or flat frame, or the sim does not advance.
 * It also saves screenshots to .run/shots/ for human review.
 */
test('boots, renders a real frame and advances the sim', async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') consoleErrors.push(m.text());
  });
  page.on('pageerror', (e) => consoleErrors.push(String(e)));

  await page.goto('/');
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 20_000 });

  const stats = await page.evaluate(() => window.__game!.pixelStats());
  expect(stats.mean, 'frame is almost black').toBeGreaterThan(12);
  expect(stats.std, 'frame is flat, nothing drawn').toBeGreaterThan(6);
  expect(stats.buckets, 'frame has too few colours').toBeGreaterThan(6);

  const before = await page.evaluate(() => window.__game!.snapshot().tick as number);
  await page.evaluate(() => {
    window.__game!.setManual(true);
    window.__game!.step(120);
  });
  const after = await page.evaluate(() => window.__game!.snapshot().tick as number);
  expect(after - before).toBeGreaterThanOrEqual(120);

  mkdirSync('.run/shots', { recursive: true });
  await page.screenshot({ path: '.run/shots/latest-boot.png' });

  const gameErrors = await page.evaluate(() => window.__game!.errors);
  expect([...consoleErrors, ...gameErrors]).toEqual([]);
});
