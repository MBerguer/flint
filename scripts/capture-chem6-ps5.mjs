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
    // Stay right on the start grid (matching docs/reference/snes-start-grid.png 1:1!)
    g.step(2);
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

  // Let live rAF loop render frames so WebGPU WGSL + dirt_devil.glb finish loading while cars remain on the grid!
  await page.waitForTimeout(1100);
  await page.evaluate(() => {
    window.__game.step(1);
  });
  await page.waitForTimeout(300);
  console.log('CAPTURE_INFO:', JSON.stringify(info));
  console.log('PAGE_ERRORS:', JSON.stringify(errors));
  await page.screenshot({ path: '.run/shots/latest-chem6-ps5.png', animations: 'disabled', timeout: 15_000 });
} finally {
  if (browser) await browser.close();
  server.kill();
}
