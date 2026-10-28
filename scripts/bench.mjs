import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';

const PORT = 5198;
const URL = `http://localhost:${PORT}`;

async function isServerUp() {
  try {
    const res = await fetch(URL);
    return res.ok;
  } catch {
    return false;
  }
}

async function waitForServer(timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (await isServerUp()) return;
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Server at ${URL} did not start within ${timeoutMs}ms`);
}

async function run() {
  mkdirSync('.run/shots', { recursive: true });

  let serverProc = null;
  if (!(await isServerUp())) {
    console.log(`Starting preview server on port ${PORT}...`);
    serverProc = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], {
      stdio: 'pipe',
      detached: false,
    });
    serverProc.on('error', (err) => console.error('Server error:', err));
    await waitForServer();
  }

  console.log('Launching headed Chrome for GPU-backed performance benchmark at 1920x1080...');
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: false,
    args: [
      '--window-size=1920,1080',
      '--use-gl=angle',
      '--enable-gpu-rasterization',
      '--disable-frame-rate-limit',
      '--disable-gpu-vsync',
    ],
  });

  try {
    const context = await browser.newContext({
      viewport: { width: 1920, height: 1080 },
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();

    // 1. HIGH Quality Benchmark
    console.log('\n--- Benchmarking HIGH Quality (10 s) ---');
    await page.goto(URL);
    await page.evaluate(() => {
      localStorage.setItem('flint_racer_settings', JSON.stringify({
        music: false,
        sfx: false,
        announcer: false,
        quality: 'high',
      }));
    });
    await page.reload();
    await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 20000 });

    await page.evaluate(() => {
      window.__game.setAutopilot(true);
    });
    // Wait for countdown to finish and 4 cars to race
    await page.waitForTimeout(3000);

    const high = await page.evaluate(() => window.__game.measurePerformance(10));
    console.log(`HIGH Quality: ${high.avgFps} fps (avg), p95=${high.p95Ms} ms, p99=${high.p99Ms} ms, ${high.frameCount} frames`);

    await page.screenshot({ path: '.run/shots/latest-perf-1080p.png' });

    // 2. LOW Quality Benchmark
    console.log('\n--- Benchmarking LOW Quality (10 s) ---');
    await page.evaluate(() => {
      localStorage.setItem('flint_racer_settings', JSON.stringify({
        music: false,
        sfx: false,
        announcer: false,
        quality: 'low',
      }));
    });
    await page.reload();
    await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 20000 });

    await page.evaluate(() => {
      window.__game.setAutopilot(true);
    });
    await page.waitForTimeout(3000);

    const low = await page.evaluate(() => window.__game.measurePerformance(10));
    console.log(`LOW Quality: ${low.avgFps} fps (avg), p95=${low.p95Ms} ms, p99=${low.p99Ms} ms, ${low.frameCount} frames`);

    const result = {
      timestamp: new Date().toISOString(),
      resolution: '1920x1080',
      browser: 'Google Chrome (headed, GPU)',
      highQuality: {
        avgFps: high.avgFps,
        minFps: high.minFps,
        p95Ms: high.p95Ms,
        p99Ms: high.p99Ms,
        frameCount: high.frameCount,
      },
      lowQuality: {
        avgFps: low.avgFps,
        minFps: low.minFps,
        p95Ms: low.p95Ms,
        p99Ms: low.p99Ms,
        frameCount: low.frameCount,
      },
      avgFps: high.avgFps,
      p95Ms: high.p95Ms,
      p99Ms: high.p99Ms,
    };

    writeFileSync('.run/bench.json', JSON.stringify(result, null, 2));
    console.log('\nBenchmark successfully written to .run/bench.json');
  } finally {
    await browser.close();
    if (serverProc) {
      serverProc.kill();
    }
  }
}

run().catch((err) => {
  console.error('Benchmark failed:', err);
  process.exit(1);
});
