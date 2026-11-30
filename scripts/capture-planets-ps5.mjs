// scripts/capture-planets-ps5.mjs - Captures headed real-GPU WebGPU+TSL screenshots of all 5 remaining planets

import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';

mkdirSync('.run/shots', { recursive: true });

const ALL_PLANETS = [
  { name: 'drakonis', query: 'drakonis' },
  { name: 'bogmire', query: 'bogmire' },
  { name: 'newMojave', query: 'new-mojave' },
  { name: 'nho', query: 'nho' },
  { name: 'inferno', query: 'inferno' },
];
const filter = process.argv[2];
const PLANETS = filter ? ALL_PLANETS.filter((p) => p.name === filter || p.query === filter) : ALL_PLANETS;

const server = spawn('npx', ['vite', 'preview', '--port', '4189', '--strictPort'], {
  stdio: 'ignore',
});

await new Promise((r) => setTimeout(r, 2000));

let browser;
try {
  browser = await chromium.launch({
    headless: false,
    args: ['--enable-unsafe-webgpu'],
  });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });

  for (const p of PLANETS) {
    const errors = [];
    const onErr = (e) => errors.push(String(e));
    page.on('pageerror', onErr);

    await page.goto(`http://localhost:4189/?planet=${p.query}&webgpu=1`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 25_000 });
    await page.waitForFunction(() => window.__game?.snapshot()?.backend === 'webgpu', null, { timeout: 15_000 }).catch(() => {});

    const info = await page.evaluate(() => {
      const g = window.__game;
      g.setManual(true);
      g.step(4);
      return { backend: g.snapshot().backend, planet: g.snapshot().planet, errors: g.errors };
    });

    await page.waitForTimeout(1000);
    await page.evaluate(() => window.__game.step(2));
    await page.waitForTimeout(250);

    const outPath = `.run/shots/latest-${p.name}-ps5.png`;
    await page.screenshot({ path: outPath, animations: 'disabled', timeout: 15_000 });
    console.log(`CAPTURED ${outPath}:`, JSON.stringify({ ...info, pageErrors: errors }));
    page.off('pageerror', onErr);
  }
} finally {
  if (browser) await browser.close();
  server.kill();
}
