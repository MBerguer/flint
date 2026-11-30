// scripts/capture-showroom-ps5.mjs - Captures headed real-GPU WebGPU+TSL showroom with all 5 hero-grade .glb models

import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';

mkdirSync('.run/shots', { recursive: true });

const server = spawn('npx', ['vite', 'preview', '--port', '4190', '--strictPort'], {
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

  await page.goto('http://localhost:4190/?showroom=1&webgpu=1', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 25_000 });
  await page.waitForFunction(() => window.__game?.snapshot()?.backend === 'webgpu', null, { timeout: 15_000 }).catch(() => {});

  // Let all 5 binary .glb models finish async loading + WebGPU TSL pipeline compile
  await page.waitForTimeout(1600);
  await page.evaluate(() => window.__game.step(2));
  await page.waitForTimeout(300);

  const info = await page.evaluate(() => ({
    backend: window.__game.snapshot().backend,
    showroom: window.__game.snapshot().showroom,
    errors: window.__game.errors,
  }));
  console.log('SHOWROOM_INFO:', JSON.stringify({ ...info, pageErrors: errors }));
  await page.screenshot({ path: '.run/shots/latest-showroom-ps5.png', animations: 'disabled', timeout: 15_000 });
} finally {
  if (browser) await browser.close();
  server.kill();
}
