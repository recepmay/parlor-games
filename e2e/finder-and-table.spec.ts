import { expect, type Page, test } from '@playwright/test';

import { GAMES } from '../src/libraries/constants/games';
import { expectAccessible, expectNoSidewaysScroll } from './support/checks';

const openFinder = async (page: Page) => {
  await page.getByRole('button', { name: 'Find a game' }).click();
  await expect(page.getByRole('searchbox', { name: 'Find a game' })).toBeFocused();
};

test('any game can be opened from any page', async ({ page }, testInfo) => {
  await page.goto('/games/nim/');
  await openFinder(page);
  await expect(page.getByRole('dialog', { name: 'Find a game' })).toContainText('Nim');
  await expectAccessible(page);
  await expectNoSidewaysScroll(page);
  await page.getByRole('searchbox', { name: 'Find a game' }).fill('sudo');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sudoku');
  await expect(page.getByRole('dialog', { name: 'Find a game' })).toBeHidden();

  await page.waitForLoadState('networkidle');
  // On a phone the button is below the game, and there are no keys to press.
  if (testInfo.project.name === 'phone') await openFinder(page);
  else await page.keyboard.press('Control+k');

  await expect(page.getByRole('dialog', { name: 'Find a game' })).toContainText('Sudoku');
  await page.getByRole('link', { name: /^Nim/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Nim');
});

test('the finder leaves with Escape, back to its button', async ({ page }) => {
  await page.goto('/games/nim/');
  await openFinder(page);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Find a game' })).toBeHidden();
  await expect(page.getByRole('button', { name: 'Find a game' })).toBeFocused();
});

test('how to play shows small boards', async ({ page }) => {
  await page.goto('/games/kings/');
  await page.getByRole('button', { name: 'How to play' }).click();
  await expect(page.getByRole('dialog', { name: 'How to play' })).toContainText('no two touch');
  await expectAccessible(page);
  await expectNoSidewaysScroll(page);
});

test('two people at one device see who won how often today', async ({ page }) => {
  await page.goto('/games/tic-tac-toe/');

  await page.evaluate(() => {
    localStorage.setItem('bentolino:player-names', JSON.stringify(['Ada', 'Bo']));
    localStorage.setItem('bentolino:preference:tic-tac-toe', JSON.stringify({ mode: 'local' }));
  });

  await page.reload();

  // The first row wins a round, and two rounds win the match. Who starts changes every round.
  for (let turn = 0; turn < 40; turn += 1) {
    if (await page.getByText(/so far\./).isVisible()) break;
    const next = page.getByRole('button', { name: 'Next round' });
    if (await next.isVisible()) await next.click();

    const free = page
      .getByRole('group', { name: /board/i })
      .getByRole('button', { disabled: false });

    if ((await free.count()) > 0)
      await free
        .first()
        .click({ timeout: 1000 })
        .catch(() => undefined);
    await page.waitForTimeout(400);
  }

  await expect(page.getByText(/(Ada 1, Bo 0|Ada 0, Bo 1) so far\./)).toBeVisible();
  // On a phone the settings are folded away.
  await expect(page.getByText('Today at this table')).toBeAttached();
  await expectNoSidewaysScroll(page);
});

/** Games in which more people can take part show who sits where before the names. */
test('every game for two uses the names that were typed', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === 'phone', 'The names do not depend on the screen.');
  test.slow();

  const slugs = GAMES.filter(({ modes }) => modes.some((mode) => mode === 'local')).map(
    ({ slug }) => slug
  );

  await page.goto('/about/');

  await page.evaluate((games) => {
    localStorage.setItem('bentolino:player-names', JSON.stringify(['Ada', 'Bo']));
    for (const game of games)
      localStorage.setItem(`bentolino:preference:${game}`, JSON.stringify({ mode: 'local' }));
  }, slugs);

  for (const slug of slugs) {
    await page.goto(`/games/${slug}/`);
    const board = page.getByRole('region', { name: 'Game board' });
    await expect(board, slug).toContainText(/Ada|Start/);
    await expect(board, slug).not.toContainText(/Player [12]/);
  }
});
