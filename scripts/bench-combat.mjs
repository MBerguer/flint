// Reviewer reference (Review 5): 10 s autopilot race at 1920x1080 with an explosion, a shot and a mine every 400 ms.
// Prints maxFrameMs and slow frames. Needs `npm run build` first.
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';

const PORT = 5196, URL = `http://localhost:${PORT}`;
const srv = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' });
for (let i = 0; i < 60; i++) {
  try {
    await fetch(URL);
    break;
  } catch {
    await new Promise((r) => setTimeout(r, 500));
  }
}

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
  const page = await (await browser.newContext({ viewport: { width: 1920, height: 1080 } })).newPage();
  page.on('console', (msg) => {
    const text = msg.text();
    if (text.includes('[SLOW FRAME]') || text.includes('[WARMUP SLOW FRAME]')) {
      console.log(`[BROWSER] ${text}`);
    }
  });

  await page.goto(URL + '/?mute=1');
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 20000 });
  await page.evaluate(() => window.__game.setAutopilot(true));
  await page.waitForTimeout(3000);

  const r = await page.evaluate(async () => {
    const g = window.__game;
    let n = 0;
    const programsBefore = g.getProgramCount?.() ?? g.snapshot().programCount ?? 0;
    const id = setInterval(() => {
      const s = g.snapshot();
      const c = s.cars?.[n % 4] ?? s.cars?.[0];
      const p = c?.pos ?? { x: 0, y: 0 };
      g.triggerExplosion?.(p, c?.z);
      g.fireWeapon?.(n % 4);
      g.spawnMine?.({ x: p.x + 1, y: p.y }, c?.z);
      n++;
    }, 400);

    const m = await g.measurePerformance(10, 2);
    clearInterval(id);
    const programsAfter = g.getProgramCount?.() ?? g.snapshot().programCount ?? 0;

    return {
      n,
      programsBefore,
      programsAfter,
      maxFrameMs: m.maxFrameMs,
      warmupMaxMs: m.warmupMaxMs,
      p99Ms: m.p99Ms,
      avgFps: m.avgFps,
      slowFrames: m.slowFrames,
    };
  });

  mkdirSync('.run', { recursive: true });
  const result = {
    timestamp: new Date().toISOString(),
    resolution: '1920x1080',
    programsBefore: r.programsBefore,
    programsAfter: r.programsAfter,
    maxFrameMs: r.maxFrameMs,
    warmupMaxMs: r.warmupMaxMs,
    p99Ms: r.p99Ms,
    avgFps: r.avgFps,
    slowFrames: r.slowFrames,
  };
  writeFileSync('.run/bench-combat.json', JSON.stringify(result, null, 2));

  console.log(`COMBAT Benchmark: ${r.avgFps} fps (avg), warmupMax=${r.warmupMaxMs} ms, maxFrame=${r.maxFrameMs} ms, p99=${r.p99Ms} ms, programsBefore=${r.programsBefore}, programsAfter=${r.programsAfter}, ${r.slowFrames.length} slow frames`);
  if (r.slowFrames.length > 0) {
    console.log('Slow frames:', JSON.stringify(r.slowFrames, null, 2));
  }
  console.log('Combat benchmark successfully written to .run/bench-combat.json');
} finally {
  await browser.close();
  srv.kill();
}
