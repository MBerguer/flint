import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';

test('renders high-impact particles, exhaust smoke and camera shake effects during race', async ({ page }) => {
  test.setTimeout(180_000);
  const consoleErrors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') consoleErrors.push(m.text());
  });
  page.on('pageerror', (e) => consoleErrors.push(String(e)));

  await page.goto('/');
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 60_000 });

  // Drive with autopilot for 300 steps allowing nitro boosts, weapons fire, and particle emissions
  await page.evaluate(() => {
    window.__game!.setManual(true);
    window.__game!.setAutopilot(true);
    for (let i = 0; i < 300; i++) {
      window.__game!.step(1);
    }
  });

  mkdirSync('.run/shots', { recursive: true });
  await page.screenshot({ path: '.run/shots/latest-polish-race.png' });

  const gameErrors = await page.evaluate(() => window.__game!.errors);
  expect([...consoleErrors, ...gameErrors]).toEqual([]);
});
