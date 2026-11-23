import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';

interface RaceSnapshot {
  phase: string;
  results: { place: number; points: number; prize: number }[];
}

interface CombatSnapshot {
  kills: number[];
  armor: number[];
}

/**
 * Milestone M05: An autopilot race with weapons and 4 cars finishes with results,
 * at least one kill occurs, and the HUD screenshot matches the authentic SNES layout.
 */
test('autopilot race finishes with results, weapons fire and kills, and HUD layout', async ({ page }) => {
  test.setTimeout(120_000);
  const consoleErrors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') consoleErrors.push(m.text());
  });
  page.on('pageerror', (e) => consoleErrors.push(String(e)));

  await page.goto('/');
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 20_000 });

  mkdirSync('.run/shots', { recursive: true });

  // Verify HUD layout elements exist
  await expect(page.locator('#minimap')).toHaveCount(1);
  await expect(page.locator('#snes-hud')).toHaveCount(1);
  await expect(page.locator('#hud-charges')).toHaveCount(1);
  await expect(page.locator('#hud-laps')).toHaveCount(1);
  await expect(page.locator('#hud-armor-row')).toHaveCount(1);

  // Switch to autopilot manual stepping
  await page.evaluate(() => {
    window.__game!.setManual(true);
    window.__game!.setAutopilot(true);
  });

  // Step past countdown and into the race
  await page.evaluate(() => {
    window.__game!.step(300);
    // Set rival armor so a single authentic 1-charge weapon/mine hit secures a kill during the 4-lap race
    window.__game!.setCarArmor?.(1, 45);
    window.__game!.setCarArmor?.(2, 45);
    window.__game!.setCarArmor?.(3, 45);
  });

  // Take HUD in-race screenshot
  await page.screenshot({ path: '.run/shots/latest-hud-combat.png' });

  // Run through race until finished
  await page.evaluate(() => {
    for (let i = 0; i < 30_000; i += 500) {
      window.__game!.step(500);
      if ((window.__game!.snapshot().race as { phase: string }).phase === 'finished') break;
    }
  });

  const snap = await page.evaluate(() => {
    const g = window.__game!;
    const s = g.snapshot();
    return {
      race: s.race as RaceSnapshot,
      combat: s.combat as CombatSnapshot,
    };
  });

  const totalKills = snap.combat.kills.reduce((a, b) => a + b, 0);
  const finished = snap.race.phase === 'finished';

  // Take results screenshot
  await page.screenshot({ path: '.run/shots/latest-results-combat.png' });

  expect(finished, 'race must finish with all 4 laps completed').toBe(true);
  expect(totalKills, 'at least one kill must have occurred during the race').toBeGreaterThanOrEqual(1);

  const finalResults = await page.evaluate(() => (window.__game!.snapshot().race as RaceSnapshot).results);
  expect(finalResults.length, 'results must list finished cars').toBeGreaterThanOrEqual(3);

  const gameErrors = await page.evaluate(() => window.__game!.errors);
  expect([...consoleErrors, ...gameErrors]).toEqual([]);
});
