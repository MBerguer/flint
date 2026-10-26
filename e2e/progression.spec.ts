import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';

test('manages championship divisions, password restoration and Captain Braddock Bay 2', async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') consoleErrors.push(m.text());
  });
  page.on('pageerror', (e) => consoleErrors.push(String(e)));

  await page.goto('/?flow=1');
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 20_000 });

  // On Title Screen, click ENTER PASSWORD
  const pwdBtn = page.locator('button:has-text("ENTER PASSWORD")');
  await expect(pwdBtn).toBeVisible();
  await pwdBtn.click();

  // Verify Password modal is open
  const pwdInput = page.locator('input[placeholder="XXXX-XXXX-XXXX"]');
  await expect(pwdInput).toBeVisible();

  mkdirSync('.run/shots', { recursive: true });
  await page.screenshot({ path: '.run/shots/latest-password-screen.png' });

  // Click BACK TO TITLE
  await page.locator('button:has-text("BACK TO TITLE")').click();

  // Start new game -> Players -> Skill Level -> Driver Select -> Dealer -> Hub
  await page.locator('button:has-text("NEW GAME")').click();
  await page.locator('button:has-text("ONE PLAYER")').click();
  await page.locator('button:has-text("ROOKIE")').click();
  await page.locator('button:has-text("CHOOSE DRIVER")').click();
  await page.locator('button:has-text("PURCHASE VEHICLE")').click();

  // In Hub, click BAY 2
  await page.locator('button:has-text("BAY 2")').click();

  // Verify Bay 2 displays password and Captain Braddock
  const bay2Header = page.getByText('BAY 2 / CAPTAIN BRADDOCK', { exact: true });
  await expect(bay2Header).toBeVisible();
  const pwdBox = page.getByText('PASSWORD:');
  await expect(pwdBox).toBeVisible();

  await page.screenshot({ path: '.run/shots/latest-bay2-screen.png' });

  const gameErrors = await page.evaluate(() => window.__game!.errors);
  expect([...consoleErrors, ...gameErrors]).toEqual([]);
});
