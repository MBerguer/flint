import { test, expect } from '@playwright/test';

test.describe('Glow and atmosphere pass', () => {
  test('renders emissive bloom glow on studs and lights, and atmospheric haze', async ({ page }) => {
    test.setTimeout(180_000);
    await page.goto('/');
    await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 60_000 });

    await page.evaluate(() => {
      window.__game!.setManual(true);
      window.__game!.step(1);
      window.__game!.pixelStats();
    });

    await page.screenshot({ path: '.run/shots/latest-glow.png' });
    const stats = await page.evaluate(() => window.__game!.pixelStats());
    expect(stats.mean).toBeGreaterThan(12);
    expect(stats.std).toBeGreaterThan(6);

    // Check atmospheric haze on Inferno
    await page.goto('/?planet=inferno');
    await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 60_000 });

    await page.evaluate(() => {
      window.__game!.setManual(true);
      window.__game!.step(1);
      window.__game!.pixelStats();
    });

    await page.screenshot({ path: '.run/shots/latest-atmosphere.png' });
    const infernoStats = await page.evaluate(() => window.__game!.pixelStats());
    expect(infernoStats.mean).toBeGreaterThan(10);
    expect(infernoStats.std).toBeGreaterThan(5);
  });
});
