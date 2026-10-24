import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';

/**
 * Task T102: the road ribbon must shade flat along the centerline. Sixty probe points along the chem6-1 centerline,
 * with the camera at the start, all have to read the same road colour, so the luminance of the run stays under 10.
 */
test('probes the road along the centerline and keeps the luminance flat', async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') consoleErrors.push(m.text());
  });
  page.on('pageerror', (e) => consoleErrors.push(String(e)));

  await page.goto('/');
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 20_000 });

  const before = await page.evaluate(() => window.__game!.snapshot().tick as number);
  await page.evaluate(() => {
    window.__game!.setManual(true);
    window.__game!.step(120);
  });
  const after = await page.evaluate(() => window.__game!.snapshot().tick as number);
  expect(after - before).toBeGreaterThanOrEqual(120);

  const results = await page.evaluate(() => {
    const g = window.__game!;
    const track = g.snapshot().track as { samples: { pos: { x: number; y: number }; z: number }[] };
    const points: { x: number; y: number; z: number }[] = [];
    for (let i = 0; i < 60 && i < track.samples.length; i += 1) {
      const s = track.samples[i]!;
      points.push({ x: s.pos.x, y: s.pos.y, z: 6 });
    }
    return g.probe(points);
  });

  for (const result of results) {
    expect(result.onScreen, 'every road probe point is on screen').toBe(true);
  }
  const lums = results.map((r) => r.luminance);
  const mean = lums.reduce((acc, l) => acc + l, 0) / lums.length;
  const variance = lums.reduce((acc, l) => acc + (l - mean) * (l - mean), 0) / lums.length;
  const std = Math.sqrt(Math.max(0, variance - mean * mean));
  expect(std, 'the road along the chem6-1 centerline must not darken into triangles').toBeLessThan(10);

  mkdirSync('.run/shots', { recursive: true });
  await page.screenshot({ path: '.run/shots/latest-road.png' });

  const gameErrors = await page.evaluate(() => window.__game!.errors);
  expect([...consoleErrors, ...gameErrors]).toEqual([]);
});
