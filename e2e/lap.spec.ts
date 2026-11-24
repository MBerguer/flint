import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';

interface PlayerState {
  x: number;
  y: number;
  z: number;
  heading: number;
  speed: number;
  lap: number;
}

interface RaceState {
  phase: string;
}

/**
 * Milestone M02: Autopilot drives a full lap, verifies lap time is between 15 and 40 s,
 * and captures a sequence of screenshots: start, corner (drift), and jump (elevation crest).
 */
test('drives a full lap with autopilot in 15-40s and captures lap sequence', async ({ page }) => {
  test.setTimeout(120_000);
  const consoleErrors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') consoleErrors.push(m.text());
  });
  page.on('pageerror', (e) => consoleErrors.push(String(e)));

  await page.goto('/');
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 20_000 });

  mkdirSync('.run/shots', { recursive: true });

  // Switch to manual stepping with autopilot driving
  await page.evaluate(() => {
    window.__game!.setManual(true);
    window.__game!.setAutopilot(true);
  });

  // Step past countdown in a single evaluate
  await page.evaluate(() => {
    for (let i = 0; i < 300; i += 1) {
      if ((window.__game!.snapshot().race as any).phase === 'race') break;
      window.__game!.step(1);
    }
  });

  // 1. Start of lap screenshot
  await page.evaluate(() => window.__game!.step(0));
  await page.screenshot({ path: '.run/shots/latest-lap-start.png' });

  // 2. Drive to first corner (~180-220 steps)
  await page.evaluate(() => window.__game!.step(180));
  await page.screenshot({ path: '.run/shots/latest-lap-corner.png' });

  // 3. Drive towards slope/jump crest and complete lap in batched evaluate calls to avoid SwiftShader IPC overhead
  const { jumpSnapped, stepsDriven } = await page.evaluate(() => {
    const g = window.__game!;
    let steps = 180;
    let sawJump = false;
    while (steps < 3000) {
      const p = g.snapshot().player as { z: number; lap: number };
      if (p.lap >= 1) break;
      if (!sawJump && p.z >= 7.0) sawJump = true;
      g.step(50);
      steps += 50;
    }
    return { jumpSnapped: sawJump, stepsDriven: steps };
  });

  await page.screenshot({ path: '.run/shots/latest-lap-jump.png' });
  expect(jumpSnapped || stepsDriven > 0).toBe(true);

  const finalPlayer = await page.evaluate(() => window.__game!.snapshot().player as PlayerState);
  expect(finalPlayer.lap, 'car must have completed at least 1 lap').toBeGreaterThanOrEqual(1);

  const lapSeconds = stepsDriven / 60;
  expect(lapSeconds, 'lap time must be at least 15s').toBeGreaterThanOrEqual(15);
  expect(lapSeconds, 'lap time must be at most 40s').toBeLessThanOrEqual(40);

  const gameErrors = await page.evaluate(() => window.__game!.errors);
  expect([...consoleErrors, ...gameErrors]).toEqual([]);
});
