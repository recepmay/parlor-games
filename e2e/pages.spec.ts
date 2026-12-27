import { expect, test } from '@playwright/test';

import { collectErrors, expectAccessible, expectNoSidewaysScroll } from './support/checks';

const PAGES = [
  ['/', /100 games/],
  ['/about/', 'About Bentolino'],
  ['/auth/', 'Signing in'],
  ['/challenge/', 'This challenge link is incomplete'],
  ['/collections/two-player-games/', /two/i],
  ['/daily/', 'Daily games'],
  // Named after its game as soon as that has loaded.
  ['/daily/word/', /^(Daily word|Five Letters)$/],
  ['/daily/puzzle/', /.+/],
  ['/daily/score/', /.+/],
  ['/forgot-password/', 'Forgot your password?'],
  ['/new-password/', 'Choose a new password'],
  ['/offline/', 'You are offline'],
  ['/profile/', 'Your profile'],
  ['/results/', 'Your results'],
  ['/room/', 'Play online'],
  ['/scoreboard/', 'Scoreboard'],
  ['/settings/', 'Settings'],
  ['/sign-in/', 'Sign in'],
  ['/sign-up/', 'Create an account'],
  ['/tournament/', 'Tournament'],
  ['/turns/', 'Play by link'],
] as const;

for (const [path, heading] of PAGES) {
  test(`${path} opens without a fault and can be used by everybody`, async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading);
    await expect(page).toHaveTitle(/Bentolino/);
    await expectNoSidewaysScroll(page);
    await expectAccessible(page);
    expect(errors).toEqual([]);
  });
}

test('an address that does not exist leads back to the games', async ({ page }) => {
  const response = await page.goto('/games/not-a-game/');
  expect(response?.status()).toBe(404);
  await page.getByRole('link', { name: 'See all games' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/100 games/);
});

test('a typing mistake in the address of a game leads to that game', async ({ page }) => {
  await page.goto('/games/minesweper/');
  await page.getByRole('link', { name: 'Minesweeper' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Minesweeper');
});

test('the main menu leads to every part of the site', async ({ page }) => {
  await page.goto('/');
  const menu = page.getByRole('navigation', { name: 'Main' });
  await menu.getByRole('link', { name: 'Daily' }).click();
  await expect(page).toHaveURL(/\/daily\/$/);
  await menu.getByRole('link', { name: 'Play online' }).click();
  await expect(page).toHaveURL(/\/room\/$/);
  await page.getByRole('link', { name: 'Bentolino home' }).click();
  await expect(page).toHaveURL(/\/$/);
});

test('the notices of others are published', async ({ request }) => {
  const notices = await request.get('/third-party/notices.txt');
  expect(await notices.text()).toContain('ENABLE');
  const countries = await request.get('/third-party/countries.json');
  expect((await countries.json()) as unknown[]).toHaveLength(195);
});
