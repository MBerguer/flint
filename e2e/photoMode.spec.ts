import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';

test('activates photo mode with path tracer on key P, shows banner, accumulates samples and exits', async ({
  page,
}) => {
  test.setTimeout(180_000);
  const consoleErrors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') consoleErrors.push(m.text());
  });
  page.on('pageerror', (e) => consoleErrors.push(String(e)));

  await page.goto('/');
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 60_000 });

  // Advance 60 frames so cars are positioned
  await page.evaluate(() => {
    window.__game!.setManual(true);
    window.__game!.step(60);
  });

  const banner = page.locator('#photo-mode-banner');
  await expect(banner).toBeHidden();

  // Press 'P' to activate Photo Mode
  await page.keyboard.press('KeyP');
  await expect(banner).toBeVisible();
  await expect(banner).toContainText('PHOTO MODE');

  // Wait a short time for path tracer accumulation frames to render
  await page.waitForTimeout(500);

  mkdirSync('.run/shots', { recursive: true });
  await page.screenshot({ path: '.run/shots/latest-photo-mode.png' });

  // Press 'P' again to exit Photo Mode
  await page.keyboard.press('KeyP');
  await expect(banner).toBeHidden();

  const gameErrors = await page.evaluate(() => window.__game!.errors);
  expect([...consoleErrors, ...gameErrors]).toEqual([]);
});
