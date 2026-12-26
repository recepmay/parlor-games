import { expect, test } from '@playwright/test';

test('a match by link travels from one device to the other', async ({ browser, page }) => {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  // Without the window of the device to share with, the link is copied.
  await page.addInitScript(() => Object.defineProperty(navigator, 'share', { value: undefined }));
  await page.goto('/turns/');
  await page.getByRole('button', { exact: true, name: 'Nim' }).click();
  const stage = page.locator('section[data-keeps-colours]');
  await stage
    .getByRole('button', { name: /take 1$/ })
    .first()
    .click();
  await stage
    .getByRole('button', { name: /^take 1/i })
    .last()
    .click();
  await page.getByRole('button', { name: 'Send the link' }).first().click();
  await expect(page.getByText('Link copied').first()).toBeAttached();
  const text = await page.evaluate(() => navigator.clipboard.readText());
  // The link names the site as it was built, and here the site is on this computer.
  const link = /\/turns\/\?\S+/.exec(text)?.[0] ?? '';
  expect(link).toContain('game=nim');

  const friend = await browser.newContext({ serviceWorkers: 'block' });
  const friendPage = await friend.newPage();
  await friendPage.goto(link);
  await expect(friendPage.getByText(/wants to play Nim/)).toBeVisible();
  await friendPage.getByRole('button', { exact: true, name: 'Play' }).click();
  await expect(friendPage.locator('section[data-keeps-colours]')).toBeVisible();
  await friend.close();
});

test('a tournament for four has a semi-final and a champion', async ({ page }) => {
  await page.goto('/tournament/');
  await page.getByLabel('Game', { exact: true }).selectOption({ label: 'Tic-Tac-Toe' });
  await page.getByRole('button', { name: 'Start the tournament' }).click();
  const stage = page.locator('section[data-keeps-colours]');

  for (let match = 0; match < 3; match++) {
    await page.getByRole('button', { exact: true, name: 'Play' }).first().click();
    await expect(stage).toBeVisible();

    // The one who begins takes the upper row. They take turns to begin, so the third round decides.
    for (let round = 0; round < 3; round++) {
      for (const place of [1, 4, 2, 5, 3]) {
        const row = Math.ceil(place / 3);
        await stage
          .getByRole('button', { name: `Row ${row}, column ${place - (row - 1) * 3}: empty` })
          .click();
      }

      if (round < 2) await stage.getByRole('button', { name: /^next/i }).click();
    }

    await page.getByRole('button', { name: 'Go on' }).click();
  }

  await expect(page.getByText(/wins the tournament!/).first()).toBeVisible();
});
