import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';

test('plays from title screen through one race and back to the hub with points and money updated', async ({ page }) => {
  test.setTimeout(120_000);
  const consoleErrors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') consoleErrors.push(m.text());
  });
  page.on('pageerror', (e) => consoleErrors.push(String(e)));

  await page.goto('/?flow=1');
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 20_000 });
  mkdirSync('.run/shots', { recursive: true });

  // 1. Title Screen
  let snap = (await page.evaluate(() => window.__game!.snapshot())) as any;
  expect(snap.championship.screen).toBe('title');
  await page.screenshot({ path: '.run/shots/latest-title.png' });

  // Click NEW GAME
  await page.locator('#flow-container button', { hasText: 'NEW GAME' }).click();
  snap = (await page.evaluate(() => window.__game!.snapshot())) as any;
  expect(snap.championship.screen).toBe('players');

  // 2. Players Screen
  await page.locator('#flow-container button', { hasText: 'ONE PLAYER' }).click();
  snap = (await page.evaluate(() => window.__game!.snapshot())) as any;
  expect(snap.championship.screen).toBe('difficulty');

  // 3. Difficulty Screen
  await page.locator('#flow-container button', { hasText: 'ROOKIE' }).click();
  snap = (await page.evaluate(() => window.__game!.snapshot())) as any;
  expect(snap.championship.screen).toBe('driverSelect');
  await page.screenshot({ path: '.run/shots/latest-driver-select.png' });

  // 4. Driver Select Screen -> Choose driver
  await page.locator('#flow-container button', { hasText: 'CHOOSE DRIVER' }).click();
  snap = (await page.evaluate(() => window.__game!.snapshot())) as any;
  expect(snap.championship.screen).toBe('dealer');

  // 5. Dealer Screen -> Purchase vehicle ($20,000 loan - $18,000 starter car = $2,000 remaining)
  await page.locator('#flow-container button', { hasText: 'PURCHASE VEHICLE' }).click();
  snap = (await page.evaluate(() => window.__game!.snapshot())) as any;
  expect(snap.championship.screen).toBe('hub');
  expect(snap.championship.score).toBe(0);
  expect(snap.championship.money).toBe(2000);
  expect(snap.championship.raceNumber).toBe(1);
  await page.screenshot({ path: '.run/shots/latest-hub.png' });

  // 6. Hub Screen -> Click START RACE
  await page.locator('#flow-container button', { hasText: 'START RACE' }).click();
  snap = (await page.evaluate(() => window.__game!.snapshot())) as any;
  expect(snap.championship.screen).toBe('race');

  // 7. Race simulation: enable autopilot, switch to manual stepping, run to finished
  await page.evaluate(() => {
    window.__game!.setManual(true);
    window.__game!.setAutopilot(true);
  });

  // Advance race until finished
  await page.evaluate(() => {
    for (let batch = 0; batch < 30; batch++) {
      window.__game!.step(500);
      const s = window.__game!.snapshot();
      if ((s.race as any).phase === 'finished') break;
    }
  });

  // Verify results overlay is shown
  await expect(page.locator('#results-overlay')).toBeVisible();

  // Click continue button on results overlay
  await page.click('#results-continue');

  // 8. Verify back on Hub Screen with points and money updated
  snap = (await page.evaluate(() => window.__game!.snapshot())) as any;
  expect(snap.championship.screen).toBe('hub');
  expect(snap.championship.score).toBeGreaterThan(0);
  expect(snap.championship.money).toBeGreaterThan(2000);
  expect(snap.championship.raceNumber).toBe(2);

  await page.screenshot({ path: '.run/shots/latest-hub-after-race.png' });

  const gameErrors = await page.evaluate(() => window.__game!.errors);
  expect([...consoleErrors, ...gameErrors]).toEqual([]);
});
