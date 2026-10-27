import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';

test('captures three Chem VI reference situations matching the SNES benchmark', async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') consoleErrors.push(m.text());
  });
  page.on('pageerror', (e) => consoleErrors.push(String(e)));

  mkdirSync('.run/shots', { recursive: true });

  // 1. Situation 1: Start grid (latest-ref-start.png)
  await page.goto('/');
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 20_000 });
  await page.evaluate(() => {
    window.__game!.setManual(true);
    window.__game!.step(1);
    window.__game!.pixelStats();
  });
  await page.screenshot({ path: '.run/shots/latest-ref-start.png' });

  // 2. Situation 2: Mid-race action with damaged smoking car and rank labels (latest-ref-action.png)
  await page.evaluate(() => {
    window.__game!.setAutopilot(true);
    // 180 frames of countdown + 45 frames of racing to get cars into side-by-side racing action
    window.__game!.step(225);
    // Damage cars 0 and 1 so they trail grey smoke puffs matching snes-race-hd.webp
    window.__game!.setCarArmor?.(0, 80);
    window.__game!.setCarArmor?.(1, 80);
    // Step frame by frame for particles to billow behind the cars
    for (let i = 0; i < 20; i++) {
      window.__game!.step(1);
    }
    window.__game!.pixelStats();
  });
  await page.screenshot({ path: '.run/shots/latest-ref-action.png' });

  // 3. Situation 3: 2P vertical split-screen with dual HUDs and dual minimaps (latest-ref-2p.png)
  await page.goto('/?split=1');
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 20_000 });
  await page.evaluate(() => {
    window.__game!.setManual(true);
    window.__game!.step(2);
    window.__game!.pixelStats();
  });

  // Verify both minimaps exist and are visible
  const minimap1 = page.locator('#minimap');
  const minimap2 = page.locator('#minimap-p1');
  await expect(minimap1).toBeVisible();
  await expect(minimap2).toBeVisible();

  // Verify both HUDs exist and are visible
  const hud1 = page.locator('#snes-hud');
  const hud2 = page.locator('#snes-hud-p1');
  await expect(hud1).toBeVisible();
  await expect(hud2).toBeVisible();

  await page.screenshot({ path: '.run/shots/latest-ref-2p.png' });

  const gameErrors = await page.evaluate(() => window.__game!.errors);
  expect([...consoleErrors, ...gameErrors]).toEqual([]);
});
