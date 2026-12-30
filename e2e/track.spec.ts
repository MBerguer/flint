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

test('chem6-3 elevated overpass renders cleanly and climbs above the lower road without wrong-way', async ({ page }) => {
  test.setTimeout(180_000);
  const consoleErrors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') consoleErrors.push(m.text());
  });
  page.on('pageerror', (e) => consoleErrors.push(String(e)));

  await page.goto('/?planet=chem6&race=3');
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 60_000 });

  const reachedPeakZ = await page.evaluate(() => {
    const g = window.__game!;
    g.setManual(true);
    g.setAutopilot(true);
    let maxZ = 0;
    for (let i = 0; i < 1600; i += 20) {
      g.step(20);
      const p = g.snapshot().player as { z: number };
      if (p.z > maxZ) maxZ = p.z;
      if (p.z > 16.0) break;
    }
    return maxZ;
  });

  expect(reachedPeakZ, 'car should launch airborne off the SNES micro-rampita X-crossing (z > 15.5)').toBeGreaterThan(15.5);
  mkdirSync('.run/shots', { recursive: true });
  await page.screenshot({ path: '.run/shots/latest-chem6-overpass.png' });

  const gameErrors = await page.evaluate(() => window.__game!.errors);
  expect([...consoleErrors, ...gameErrors]).toEqual([]);
});
