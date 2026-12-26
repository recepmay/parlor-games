import { expect, test } from '@playwright/test';

import words from '@/libraries/constants/game-data/five-letter-words.json';

const NOW = new Date('2026-12-25T10:00:00');

test('the daily word is the same after a reload, and counts for the streak', async ({ page }) => {
  await page.clock.install({ time: NOW });
  await page.goto('/daily/word/');
  await page.locator('section[data-keeps-colours] button').first().waitFor();

  const guess = async (word: string) => {
    await page.keyboard.type(word);
    await page.keyboard.press('Enter');
    await page.clock.runFor(1_500);
  };

  await guess('crane');
  await page.reload();
  await page.locator('section[data-keeps-colours] button').first().waitFor();
  await page.clock.runFor(1_000);
  await expect(page.getByText(/c, .*|C/).first()).toBeAttached();

  // Seven guesses in all: this one and six that are certainly words.
  for (const word of words.answers.slice(0, 6)) await guess(word);
  await page.clock.runFor(3_000);
  await expect(page.locator('section[aria-live="polite"][tabindex]')).toBeVisible();
  const done = await page.evaluate(() => localStorage.getItem('bentolino:daily-done'));
  expect(done).toContain('2026-12-25');
  expect(done).toContain('word');
});

test('an earlier day can be played after all', async ({ page }) => {
  await page.goto('/daily/');
  await expect(page.getByRole('heading', { name: 'Earlier days' })).toBeVisible();
  const [game] = await page.locator('main a[href*="/daily/"]').all();
  await game?.click();
  await expect(page.locator('section[data-keeps-colours]')).toBeVisible();
});
