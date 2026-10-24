import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';

/**
 * Plateau scene test (T101): the plateau blocks rise from the ground plane (z = 0) to the plateau top (D4.4), the
 * road ribbon sits on the top of the box lifted by 0.05, and the cliff face reads darker than the road top.
 */
test('renders the plateau, probes the road and the cliff', async ({ page }) => {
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

  const probes = await page.evaluate(() => {
    const g = window.__game!;
    const player = g.snapshot().player as { x: number; y: number; z: number };
    const TILE = 24;
    return {
      /** road centerline at the player's start, on the plateau top (z = 6) */
      road: g.probe([{ x: player.x, y: player.y + 3, z: 6 }]),
      /** ground one tile outside the plateau, on the ground plane (z = 0) */
      ground: g.probe([{ x: player.x, y: player.y - 2 * TILE, z: 0 }]),
      /** cliff face at mid height between the ground and the plateau top (z = 3) */
      cliff: g.probe([{ x: player.x, y: player.y, z: 3 }]),
    };
  });

  const road = probes.road[0]!;
  const ground = probes.ground[0]!;
  const cliff = probes.cliff[0]!;
  expect(road.onScreen, 'the road probe is on screen').toBe(true);
  expect(ground.onScreen, 'the ground probe is on screen').toBe(true);
  expect(cliff.onScreen, 'the cliff probe is on screen').toBe(true);

  expect(cliff.luminance, 'the cliff face is darker than the road top').toBeLessThan(road.luminance);
  expect(ground.luminance, 'the ground colour differs from the road top').not.toBeCloseTo(road.luminance, 0);
  expect(ground.luminance, 'the ground colour differs from the cliff face').not.toBeCloseTo(cliff.luminance, 0);

  mkdirSync('.run/shots', { recursive: true });
  await page.screenshot({ path: '.run/shots/latest-plateau.png' });

  const gameErrors = await page.evaluate(() => window.__game!.errors);
  expect([...consoleErrors, ...gameErrors]).toEqual([]);
});
