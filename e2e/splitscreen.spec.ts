import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';

test('renders two-player vertical split-screen with dual cameras, divider, and HUDs', async ({ page }) => {
  test.setTimeout(180_000);
  const consoleErrors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') consoleErrors.push(m.text());
  });
  page.on('pageerror', (e) => consoleErrors.push(String(e)));

  await page.goto('/?split=1');
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 60_000 });

  const snap = (await page.evaluate(() => window.__game!.snapshot())) as any;
  expect(snap.isSplit).toBe(true);

  // Check split divider line
  const divider = page.locator('#split-divider');
  await expect(divider).toBeVisible();

  // Check dual HUDs for Player 1 (top) and Player 2 (bottom)
  const hudP1 = page.locator('#snes-hud');
  const hudP2 = page.locator('#snes-hud-p1');
  await expect(hudP1).toBeVisible();
  await expect(hudP2).toBeVisible();

  mkdirSync('.run/shots', { recursive: true });
  await page.screenshot({ path: '.run/shots/latest-splitscreen.png' });

  // Drive both players for 200 steps and capture in-action race
  await page.evaluate(() => {
    window.__game!.setManual(true);
    window.__game!.setAutopilot(true);
    for (let i = 0; i < 200; i++) {
      window.__game!.step(1);
    }
  });

  await page.screenshot({ path: '.run/shots/latest-splitscreen-race.png' });

  const gameErrors = await page.evaluate(() => window.__game!.errors);
  expect([...consoleErrors, ...gameErrors]).toEqual([]);
});
