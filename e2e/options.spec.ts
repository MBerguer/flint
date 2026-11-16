import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';

test('opens options overlay, toggles audio channels and saves options shot', async ({ page }) => {
  test.setTimeout(180_000);
  const consoleErrors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') consoleErrors.push(m.text());
  });
  page.on('pageerror', (e) => consoleErrors.push(String(e)));

  await page.goto('/');
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 60_000 });

  // Initial audio state: all true
  let snapshot = (await page.evaluate(() => window.__game!.snapshot())) as any;
  expect(snapshot.audio.music).toBe(true);
  expect(snapshot.audio.sfx).toBe(true);
  expect(snapshot.audio.announcer).toBe(true);
  expect(snapshot.optionsOpen).toBe(false);

  // Open options overlay via button
  await page.click('#options-toggle-btn');
  snapshot = (await page.evaluate(() => window.__game!.snapshot())) as any;
  expect(snapshot.optionsOpen).toBe(true);

  // Verify options modal is visible
  const modalVisible = await page.isVisible('#options-overlay');
  expect(modalVisible).toBe(true);

  // Take screenshot for visual inspection
  mkdirSync('.run/shots', { recursive: true });
  await page.screenshot({ path: '.run/shots/latest-options.png' });

  // Toggle Music button inside modal
  const buttons = page.locator('#options-overlay button');
  // First button is MUSIC, second SFX, third LARRY, fourth RESUME
  await buttons.nth(0).click();
  snapshot = (await page.evaluate(() => window.__game!.snapshot())) as any;
  expect(snapshot.audio.music).toBe(false);

  // Toggle SFX button
  await buttons.nth(1).click();
  snapshot = (await page.evaluate(() => window.__game!.snapshot())) as any;
  expect(snapshot.audio.sfx).toBe(false);

  // Toggle Announcer button
  await buttons.nth(2).click();
  snapshot = (await page.evaluate(() => window.__game!.snapshot())) as any;
  expect(snapshot.audio.announcer).toBe(false);

  // Click RESUME to close
  await buttons.nth(3).click();
  snapshot = (await page.evaluate(() => window.__game!.snapshot())) as any;
  expect(snapshot.optionsOpen).toBe(false);

  const gameErrors = await page.evaluate(() => window.__game!.errors);
  expect([...consoleErrors, ...gameErrors]).toEqual([]);
});
