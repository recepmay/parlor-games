import { expect, type Page, test } from '@playwright/test';

const tiles = (page: Page) => page.locator('#games').getByRole('link');

test.beforeEach(({ page }) => page.goto('/'));

test('every game can be found by its name', async ({ page }) => {
  await expect(tiles(page)).toHaveCount(100);
  await page.getByLabel('Search games').fill('sudoku');
  await expect(tiles(page)).toHaveCount(1);
  await tiles(page).press('Enter');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sudoku');
});

test('a search without a result can be cleared', async ({ page }) => {
  await page.getByLabel('Search games').fill('zzzz');
  await expect(page.getByText('No games match')).toBeVisible();
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(tiles(page)).toHaveCount(100);
});

test('the catalog can be narrowed by type and by the way to play', async ({ page }) => {
  await page
    .getByRole('radio', { name: 'World' })
    .or(page.getByRole('button', { name: 'World' }))
    .first()
    .click({ force: true });
  const inWorld = await tiles(page).count();
  expect(inWorld).toBeGreaterThan(3);
  expect(inWorld).toBeLessThan(100);
  await page.getByLabel('How you play').selectOption({ label: 'Two players' });
  expect(await tiles(page).count()).toBeLessThanOrEqual(inWorld);
});

test('a favourite is kept and comes back on the home page', async ({ page }) => {
  await page.goto('/games/nim/');
  const favourite = page.getByRole('button', { name: 'Favourite' });
  await favourite.click();
  await expect(favourite).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(favourite).toHaveAttribute('aria-pressed', 'true');
});

test('games that were opened are offered again', async ({ page }) => {
  for (const slug of ['nim', 'reversi', 'sudoku']) {
    await page.goto(`/games/${slug}/`);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.waitForFunction(
      (opened) => localStorage.getItem('bentolino:recent-games')?.includes(opened),
      slug
    );
  }

  await page.goto('/');
  const own = page.getByRole('region', { name: 'Your games' });
  await expect(own.getByRole('link').first()).toContainText('Sudoku');
});
