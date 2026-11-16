import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';

/**
 * Track scene test: the game boots on the Chem VI track, renders a real frame with the plateau mesh, ground and road,
 * and saves the screenshot for human review (DESIGN.md D4.4).
 */
test('loads the chem6 track, renders a real frame and saves the track shot', async ({ page }) => {
  test.setTimeout(180_000);
  const consoleErrors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') consoleErrors.push(m.text());
  });
  page.on('pageerror', (e) => consoleErrors.push(String(e)));

  await page.goto('/');
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 60_000 });

  const stats = await page.evaluate(() => window.__game!.pixelStats());
  expect(stats.mean, 'frame is almost black').toBeGreaterThan(20);
  expect(stats.std, 'frame is flat, nothing drawn').toBeGreaterThan(10);
  expect(stats.buckets, 'frame has too few colours').toBeGreaterThan(10);

  const before = await page.evaluate(() => window.__game!.snapshot().tick as number);
  await page.evaluate(() => {
    window.__game!.setManual(true);
    window.__game!.step(120);
  });
  const after = await page.evaluate(() => window.__game!.snapshot().tick as number);
  expect(after - before).toBeGreaterThanOrEqual(120);

  mkdirSync('.run/shots', { recursive: true });
  await page.screenshot({ path: '.run/shots/latest-track.png' });

  const gameErrors = await page.evaluate(() => window.__game!.errors);
  expect([...consoleErrors, ...gameErrors]).toEqual([]);
});
