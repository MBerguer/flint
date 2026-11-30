// scripts/capture-combat-ps5.mjs - Captures headed real-GPU WebGPU+TSL combat action (explosion, smoke, sparks, SSR)

import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';

mkdirSync('.run/shots', { recursive: true });

const server = spawn('npx', ['vite', 'preview', '--port', '4191', '--strictPort'], {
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
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));

  await page.goto('http://localhost:4191/?planet=chem6&webgpu=1', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 25_000 });
  await page.waitForFunction(() => window.__game?.snapshot()?.backend === 'webgpu', null, { timeout: 15_000 }).catch(() => {});

  await page.waitForTimeout(900);
  const info = await page.evaluate(() => {
    const g = window.__game;
    g.setManual(true);
    g.setAutopilot(true);
    g.step(215);
    g.setCarArmor?.(0, 90);
    g.setCarArmor?.(1, 70);
    for (let i = 0; i < 12; i++) g.step(1);
    const snap = g.snapshot();
    const p = snap.player;
    const fx = Math.cos(p.heading), fy = Math.sin(p.heading);
    g.fireWeapon?.(0);
    g.spawnMine?.({ x: p.x + fx * 8, y: p.y + fy * 8 }, p.z);
    g.triggerExplosion?.({ x: p.x + fx * 4.2, y: p.y + fy * 4.2 - 1.6 }, p.z);
    for (let i = 0; i < 4; i++) g.step(1);
    return { backend: g.snapshot().backend, planet: g.snapshot().planet, errors: g.errors };
  });

  await page.waitForTimeout(350);
  console.log('COMBAT_INFO:', JSON.stringify({ ...info, pageErrors: errors }));
  await page.screenshot({ path: '.run/shots/latest-combat-ps5.png', animations: 'disabled', timeout: 15_000 });
} finally {
  if (browser) await browser.close();
  server.kill();
}
