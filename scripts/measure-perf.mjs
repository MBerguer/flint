import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';

async function main() {
  console.log('Starting preview server...');
  const server = spawn('npm', ['run', 'preview'], { stdio: 'inherit' });
  
  // Wait for server
  await new Promise((r) => setTimeout(r, 2000));

  console.log('Launching browser with GPU acceleration at 1920x1080...');
  const browser = await chromium.launch({
    headless: false,
    args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-gl=angle', '--enable-zero-copy'],
  });

  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
  });

  const page = await context.newPage();
  const errors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(err.message));

  console.log('Navigating to http://localhost:5198 ...');
  await page.goto('http://localhost:5198');
  await page.waitForFunction(() => Boolean(window.__game));

  console.log('Dismissing screens to enter race...');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(500);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(500);

  // If hub screen is shown, click Start Race
  const startBtn = page.getByRole('button', { name: 'START RACE' });
  if (await startBtn.isVisible({ timeout: 1000 }).catch(() => false)) {
    await startBtn.click();
    await page.waitForTimeout(500);
  }

  // Ensure game is running in race mode with autopilot
  await page.evaluate(() => {
    window.__game.setAutopilot(true);
  });

  console.log('Benchmarking 10 seconds of 1080p race rendering on GPU...');
  const stats = await page.evaluate(async () => {
    return await window.__game.measurePerformance(10);
  });

  console.log('=== Performance Benchmark Results (1080p, 10s) ===');
  console.log(`Frame Count : ${stats.frameCount}`);
  console.log(`Average FPS : ${stats.avgFps} fps`);
  console.log(`Min FPS     : ${stats.minFps} fps`);
  console.log(`p95 Frame   : ${stats.p95Ms} ms`);
  console.log(`p99 Frame   : ${stats.p99Ms} ms`);
  console.log(`Errors count: ${errors.length}`);
  if (errors.length > 0) {
    console.log('Errors:', errors);
  }

  await page.screenshot({ path: '.run/shots/latest-perf-1080p.png' });
  console.log('Screenshot saved to .run/shots/latest-perf-1080p.png');

  await browser.close();
  server.kill();
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
