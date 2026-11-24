import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';

async function assertScreenCoversRaceAndPaused(page: any) {
  const tick1 = ((await page.evaluate(() => window.__game!.snapshot())) as any).tick;
  await page.waitForTimeout(1000);
  const tick2 = ((await page.evaluate(() => window.__game!.snapshot())) as any).tick;
  expect(tick2).toBe(tick1);

  const canvasHiddenOrCovered = await page.evaluate(() => {
    const canvas = document.querySelector('#app canvas') as HTMLElement | null;
    if (!canvas) return true;
    const canvasStyle = window.getComputedStyle(canvas);
    if (canvasStyle.display === 'none' || canvasStyle.visibility === 'hidden') return true;
    const flow = document.getElementById('flow-container');
    if (!flow) return false;
    const flowStyle = window.getComputedStyle(flow);
    return flowStyle.display !== 'none' && flowStyle.position === 'fixed' && flowStyle.opacity !== '0';
  });
  expect(canvasHiddenOrCovered).toBe(true);
}

test('walks through every screen and captures pixel-faithful shots per RESEARCH 7.4', async ({ page }) => {
  test.setTimeout(120_000);
  const consoleErrors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') consoleErrors.push(m.text());
  });
  page.on('pageerror', (e) => consoleErrors.push(String(e)));

  mkdirSync('.run/shots', { recursive: true });

  await page.goto('/?flow=1');
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 20_000 });

  // 1. Title Screen
  await assertScreenCoversRaceAndPaused(page);
  await page.screenshot({ path: '.run/shots/latest-screen-title.png' });

  // 2. Players Screen
  await page.locator('#flow-container button', { hasText: 'NEW GAME' }).click();
  await assertScreenCoversRaceAndPaused(page);
  await page.screenshot({ path: '.run/shots/latest-screen-players.png' });

  // 3. Difficulty Screen
  await page.locator('#flow-container button', { hasText: 'ONE PLAYER' }).click();
  await assertScreenCoversRaceAndPaused(page);
  await page.screenshot({ path: '.run/shots/latest-screen-difficulty.png' });

  // 4. Driver Select Screen (Hero selection with portraits)
  await page.locator('#flow-container button', { hasText: 'ROOKIE' }).click();
  await assertScreenCoversRaceAndPaused(page);
  await page.screenshot({ path: '.run/shots/latest-screen-driver.png' });

  // 5. Dealer Screen (Fast Eddie's with Eddie portrait, turntable, and repaint)
  await page.locator('#flow-container button', { hasText: 'CHOOSE DRIVER' }).click();
  await assertScreenCoversRaceAndPaused(page);
  // Test Fast Eddie car repainting (docs/RESEARCH.md line 411)
  await page.locator('button[title="ELECTRIC BLUE"]').click();
  await page.locator('#flow-container button', { hasText: 'REPAINT CAR' }).click();
  await expect(page.locator('#flow-container')).toContainText('ELECTRIC BLUE');
  await page.screenshot({ path: '.run/shots/latest-screen-dealer.png' });

  // 6. Hub Screen (5 original icons, dual portraits, championship stats)
  await page.locator('#flow-container button', { hasText: 'PURCHASE VEHICLE' }).click();
  await assertScreenCoversRaceAndPaused(page);
  await page.screenshot({ path: '.run/shots/latest-screen-hub.png' });

  // 7. Shop Screen (Gordo the Saurion's gift shop with Gordo portrait)
  await page.locator('#flow-container button', { hasText: 'SHOP' }).click();
  await assertScreenCoversRaceAndPaused(page);
  await page.screenshot({ path: '.run/shots/latest-screen-shop.png' });
  await page.locator('#flow-container button', { hasText: 'RETURN TO HUB' }).click();

  // 8. Bay 2 Screen (Captain Braddock with Braddock portrait, hints, and password)
  await page.locator('#flow-container button', { hasText: 'BAY 2' }).click();
  await assertScreenCoversRaceAndPaused(page);
  // Test Captain Floyd hints (docs/RESEARCH.md line 413)
  await expect(page.locator('#floyd-hint')).toContainText('HINTS BY FLOYD:');
  await page.screenshot({ path: '.run/shots/latest-screen-bay2.png' });
  await page.locator('#flow-container button', { hasText: 'RETURN TO HUB' }).click();

  // 9. Space Travel Cutscene (animated Space Limo + hyperspace starfield)
  await page.evaluate(() => window.__game!.setScreen?.('travel'));
  await assertScreenCoversRaceAndPaused(page);
  await page.screenshot({ path: '.run/shots/latest-screen-travel.png' });

  // 9b. Division Promotion & Championship Ending Cutscenes
  await page.evaluate(() => window.__game!.setScreen?.('promotion'));
  await assertScreenCoversRaceAndPaused(page);
  await page.screenshot({ path: '.run/shots/latest-screen-promotion.png' });

  await page.evaluate(() => window.__game!.setScreen?.('ending'));
  await assertScreenCoversRaceAndPaused(page);
  await page.screenshot({ path: '.run/shots/latest-screen-ending.png' });

  // 10. Password Screen (with 12-char virtual keypad)
  await page.evaluate(() => window.__game!.setScreen?.('password'));
  await assertScreenCoversRaceAndPaused(page);
  await page.screenshot({ path: '.run/shots/latest-screen-password.png' });

  // 11. Results Overlay with trophy icons and podium places
  await page.evaluate(() => {
    window.__game!.setScreen?.('race');
    window.__game!.setManual(true);
    window.__game!.setAutopilot(true);
    for (let i = 0; i < 150_000; i += 1000) {
      window.__game!.step(1000);
      if ((window.__game!.snapshot().race as { phase: string }).phase === 'finished') break;
    }
  });
  await expect(page.locator('#results-overlay')).toBeVisible();
  await page.screenshot({ path: '.run/shots/latest-screen-results.png' });

  const gameErrors = await page.evaluate(() => window.__game!.errors);
  expect([...consoleErrors, ...gameErrors]).toEqual([]);
});
