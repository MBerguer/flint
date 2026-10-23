import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';

/**
 * Task T015: the results overlay after the race. A full race is run with the scripted autopilot of the debug API and
 * the finishing overlay must show the top three with the trophy name, the points and the prize of RESEARCH.md 1.4, plus
 * the Continue button.
 */
test('the results overlay shows the top three with the right point values after the race', async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') consoleErrors.push(m.text());
  });
  page.on('pageerror', (e) => consoleErrors.push(String(e)));

  await page.goto('/');
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 20_000 });

  await page.evaluate(() => {
    window.__game!.setManual(true);
    window.__game!.setAutopilot(true);
    for (let i = 0; i < 150_000; i += 1000) {
      window.__game!.step(1000);
      if ((window.__game!.snapshot().race as { phase: string }).phase === 'finished') break;
    }
  });

  const race = (await page.evaluate(() => window.__game!.snapshot().race)) as { phase: string };
  expect(race.phase).toBe('finished');

  const overlay = page.locator('#results-overlay');
  await expect(overlay).toBeVisible();

  const rows = page.locator('#results-overlay .results-row');
  await expect(rows).toHaveCount(3);

  const first = page.locator('#results-overlay .results-row').nth(0);
  await expect(first).toContainText('Gemini Gold Trophy');
  await expect(first).toContainText('400');
  await expect(first).toContainText('$10,000');

  const second = page.locator('#results-overlay .results-row').nth(1);
  await expect(second).toContainText('Silver Atlas Trophy');
  await expect(second).toContainText('200');
  await expect(second).toContainText('$7,000');

  const third = page.locator('#results-overlay .results-row').nth(2);
  await expect(third).toContainText('Blue Ribbon');
  await expect(third).toContainText('100');
  await expect(third).toContainText('$4,000');

  mkdirSync('.run/shots', { recursive: true });
  await page.screenshot({ path: '.run/shots/latest-results.png' });

  await page.locator('#results-continue').click();
  await expect(overlay).toBeHidden();

  const gameErrors = await page.evaluate(() => window.__game!.errors);
  expect([...consoleErrors, ...gameErrors]).toEqual([]);
});
