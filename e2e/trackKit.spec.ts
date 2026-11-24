import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const PLATEAU_BASE = 14;

interface PlanetTestDef {
  name: string;
  query: string;
  checkRoad(r: { r: number; g: number; b: number; luminance: number }[]): void;
}

const PLANETS: PlanetTestDef[] = [
  {
    name: 'chem6',
    query: '/',
    checkRoad(probes) {
      const lums = probes.map((p) => p.luminance);
      const median = [...lums].sort((a, b) => a - b)[Math.floor(lums.length / 2)]!;
      expect(median, 'chem6 road is near black').toBeLessThan(35);
    },
  },
  {
    name: 'drakonis',
    query: '/?planet=drakonis',
    checkRoad(probes) {
      const purplish = probes.filter((p) => p.b >= p.g && (p.r > p.g || p.b > 25));
      expect(purplish.length, 'drakonis road reads dark violet/purple').toBeGreaterThan(probes.length / 2);
    },
  },
  {
    name: 'bogmire',
    query: '/?planet=bogmire',
    checkRoad(probes) {
      const brownish = probes.filter((p) => p.r >= p.b);
      expect(brownish.length, 'bogmire road reads earthy brown mud').toBeGreaterThan(probes.length / 2);
    },
  },
  {
    name: 'newMojave',
    query: '/?planet=new-mojave',
    checkRoad(probes) {
      const olive = probes.filter((p) => p.g >= p.b || p.luminance < 35);
      expect(olive.length, 'new mojave road reads dark olive green').toBeGreaterThan(probes.length / 2);
    },
  },
  {
    name: 'nho',
    query: '/?planet=nho',
    checkRoad(probes) {
      const icy = probes.filter((p) => p.b > p.r + 20);
      expect(icy.length, 'nho road reads vibrant glacial blue ice').toBeGreaterThan(probes.length / 2);
    },
  },
  {
    name: 'inferno',
    query: '/?planet=inferno',
    checkRoad(probes) {
      const darkBasalt = probes.filter((p) => p.luminance < 40 || p.r >= p.g);
      expect(darkBasalt.length, 'inferno road reads dark charcoal basalt').toBeGreaterThan(probes.length / 2);
    },
  },
];

for (const p of PLANETS) {
  test(`track kit reads authentic ${p.name} look and captures screenshot`, async ({ page }) => {
    test.setTimeout(120_000);
    const consoleErrors: string[] = [];
    page.on('console', (m) => {
      if (m.type() === 'error') consoleErrors.push(m.text());
    });
    page.on('pageerror', (e) => consoleErrors.push(String(e)));

    await page.goto(p.query);
    await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 20_000 });

    const probes = await page.evaluate((base) => {
      const g = window.__game!;
      g.setManual(true);
      g.step(1);
      type S = { pos: { x: number; y: number }; z: number; heading: number; width: number };
      const samples = (g.snapshot().track as { samples: S[] }).samples;
      const at = (i: number, d: number, dz: number) => {
        const s = samples[i]!;
        return { x: s.pos.x - Math.sin(s.heading) * d, y: s.pos.y + Math.cos(s.heading) * d, z: base + s.z + dz };
      };
      const ahead = Array.from({ length: 16 }, (_, k) => 4 + k);
      return {
        road: g.probe(ahead.map((i) => at(i, 0.5, 0.03))),
        wall: g.probe(Array.from({ length: 16 }, (_, k) => k).map((i) => at(i, -(samples[i]!.width / 2 + 1.0), -1.2))),
      };
    }, PLATEAU_BASE);

    for (const r of probes.road) expect(r.onScreen, 'road probe point is on screen').toBe(true);
    p.checkRoad(probes.road);

    mkdirSync('.run/shots', { recursive: true });
    await page.screenshot({ path: `.run/shots/latest-kit-${p.name}.png` });

    const gameErrors = await page.evaluate(() => window.__game!.errors);
    expect([...consoleErrors, ...gameErrors]).toEqual([]);
  });
}
