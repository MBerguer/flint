import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';

/**
 * Chem VI track kit against docs/ART-TARGET.md, read off the screen with probe(): a near-black road with a thin red
 * grid, silver canister columns on the cliff wall nearest the camera, and a black and white checkered start line.
 * Replaces the old plateau and road specs, which measured the box plateau this kit replaced.
 */
const PLATEAU_BASE = 14;

test('chem6 track kit reads like the reference on screen', async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') consoleErrors.push(m.text());
  });
  page.on('pageerror', (e) => consoleErrors.push(String(e)));

  await page.goto('/');
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 20_000 });

  const probes = await page.evaluate((base) => {
    const g = window.__game!;
    g.setManual(true);
    g.step(1);
    type S = { pos: { x: number; y: number }; z: number; heading: number; width: number };
    const samples = (g.snapshot().track as { samples: S[] }).samples;
    // lateral offset d (positive = left of travel) at height z above the road under sample i
    const at = (i: number, d: number, dz: number) => {
      const s = samples[i]!;
      return { x: s.pos.x - Math.sin(s.heading) * d, y: s.pos.y + Math.cos(s.heading) * d, z: base + s.z + dz };
    };
    const ahead = Array.from({ length: 24 }, (_, k) => 6 + k);
    return {
      road: g.probe(ahead.map((i) => at(i, 0.5, 0.03))),
      // the right-hand wall faces the camera on the opening straight
      wall: g.probe(Array.from({ length: 24 }, (_, k) => k).map((i) => at(i, -(samples[i]!.width / 2 + 1.0), -1.2))),
      checker: g.probe([-4, -3, -2, -1, 0, 1, 2, 3, 4].flatMap((d) => [at(0, d, 0.06), at(1, d, 0.06)])),
    };
  }, PLATEAU_BASE);

  const lum = (r: { luminance: number }) => r.luminance;
  const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]!;

  for (const r of probes.road) expect(r.onScreen, 'road probe point is on screen').toBe(true);
  const roadLums = probes.road.map(lum);
  probes.wall = probes.wall.filter((r) => r.onScreen);
  expect(probes.wall.length, 'enough of the near wall is on screen').toBeGreaterThan(12);
  expect(median(roadLums), 'the road is near black').toBeLessThan(30);
  expect(Math.max(...roadLums), 'no bright patches on the road (old fan artifact)').toBeLessThan(90);

  const wallLums = probes.wall.map(lum);
  expect(median(wallLums), 'the canister wall reads silver, well above the road').toBeGreaterThan(median(roadLums) + 40);
  const greyish = probes.wall.filter((r) => Math.abs(r.r - r.b) < 50).length;
  expect(greyish, 'most wall probes are neutral grey metal').toBeGreaterThan(probes.wall.length / 2);

  const checkerLums = probes.checker.filter((r) => r.onScreen).map(lum);
  expect(Math.max(...checkerLums), 'checker has white squares').toBeGreaterThan(150);
  expect(Math.min(...checkerLums), 'checker has black squares').toBeLessThan(40);

  mkdirSync('.run/shots', { recursive: true });
  await page.screenshot({ path: '.run/shots/latest-track-kit.png' });

  const gameErrors = await page.evaluate(() => window.__game!.errors);
  expect([...consoleErrors, ...gameErrors]).toEqual([]);
});
