import { expect, test } from '@playwright/test';

test.use({ serviceWorkers: 'allow' });

test('a game that was opened before still works without internet', async ({ context, page }) => {
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.goto('/games/reversi/');
  await expect(page.locator('section[data-keeps-colours] button').first()).toBeVisible();
  await page.waitForLoadState('networkidle');
  await context.setOffline(true);
  await page.goto('/games/reversi/');
  await expect(page.locator('section[data-keeps-colours] button').first()).toBeVisible();
  await page.goto('/games/nim/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('You are offline');
});
