// scripts/capture-chem6-ps5.mjs - Captures headed real-GPU WebGPU+TSL Chem VI vertical slice screenshot

import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';

mkdirSync('.run/shots', { recursive: true });

const server = spawn('npx', ['vite', 'preview', '--port', '4188', '--strictPort'], {
  stdio: 'ignore',
});

await new Promise((r) => setTimeout(r, 2000));

const errors = [];
let browser;
try {
  browser = await chromium.launch({
    headless: false,
    args: ['--enable-unsafe-webgpu'],
  });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') errors.push(`console.${m.type()}: ${m.text()}`);
  });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.stack || String(e)}`));

  await page.goto('http://localhost:4188/?planet=chem6&webgpu=1', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 25_000 });
  // Wait for async WebGPU init + TSL post-processing compilation
  await page.waitForFunction(() => window.__game?.snapshot()?.backend === 'webgpu', null, { timeout: 15_000 }).catch(() => {});

  const info = await page.evaluate(() => {
    const g = window.__game;
    g.setManual(true);
    g.setAutopilot(true);
    // Advance past countdown + into action under a gantry arch
    g.step(210);
    const snap = g.snapshot();
    const p = snap.player;
    // Trigger textured FBM fire/smoke explosion + muzzle flash + mine ahead of the pack
    g.fireWeapon?.(0);
    g.spawnMine?.({ x: p.x + Math.cos(p.heading) * 7, y: p.y + Math.sin(p.heading) * 7 }, p.z);
    g.triggerExplosion?.({ x: p.x + Math.cos(p.heading) * 4.5, y: p.y + Math.sin(p.heading) * 4.5 - 2.2 }, p.z);
    g.step(4);
    const canvases = [...document.querySelectorAll('canvas')].map((c) => {
      const r = c.getBoundingClientRect();
      return { id: c.id, w: c.width, h: c.height, rw: r.width, rh: r.height, disp: getComputedStyle(c).display };
    });
    return {
      backend: g.snapshot().backend,
      planet: g.snapshot().planet,
      canvases,
      errors: g.errors,
    };
  });

  // Let live rAF loop render several frames so WebGPU WGSL pipelines finish compiling and present!
  await page.evaluate(() => window.__game.setManual(false));
  await page.waitForTimeout(900);
  console.log('CAPTURE_INFO:', JSON.stringify(info));
  console.log('PAGE_ERRORS:', JSON.stringify(errors));
  await page.screenshot({ path: '.run/shots/latest-chem6-ps5.png', animations: 'disabled', timeout: 15_000 });
} finally {
  if (browser) await browser.close();
  server.kill();
}
