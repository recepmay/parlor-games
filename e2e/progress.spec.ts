import { expect, test } from '@playwright/test';

import { PLAYERS } from './players';
import { Table } from './support/table';

test('a win is counted on the results, the scoreboard and in the menu', async ({ page }) => {
  const table = new Table(page, 'typing-race');
  await table.open();

  for (let turn = 0; turn < 40 && !(await table.isOver()); turn++) {
    await PLAYERS['typing-race'].takeTurn(table, turn);
    await table.advance(300);
  }

  await expect(table.result).toContainText('First win');
  await page.goto('/results/');
  await expect(page.getByRole('row', { name: /Typing Race/ })).toBeVisible();
  await page.goto('/scoreboard/');
  await expect(page.getByText('20 points').first()).toBeAttached();
});

test('a puzzle that was closed halfway goes on where it was', async ({ page }) => {
  const table = new Table(page, 'sudoku');
  await table.open();
  for (let turn = 0; turn < 3; turn++) await table.press(/^hint/i);
  await table.advance(1_000);
  const given = () => table.labels(/, given$|: \d$/);
  const before = await given();
  await page.reload();
  await table.sitDown();
  expect(await given()).toEqual(before);
  await page.goto('/');
  await expect(page.getByText('Continue').first()).toBeVisible();
});

test('a faster solution is a new best time, and stays with the game', async ({ page }) => {
  const key = 'bentolino:best-time:find-the-pairs-medium';
  await page.addInitScript((name) => {
    if (localStorage.getItem(name) === null) localStorage.setItem(name, '3599');
  }, key);
  const table = new Table(page, 'find-the-pairs');
  await table.open();

  for (let turn = 0; turn < 200 && !(await table.isOver()); turn++) {
    await PLAYERS['find-the-pairs'].takeTurn(table, turn);
    await table.advance(PLAYERS['find-the-pairs'].pace ?? 450);
  }

  await expect(table.result).toContainText('New best time!');
  await expect(table.result).toContainText('Your best was 59:59.');
  const seconds = await page.evaluate((name) => Number(localStorage.getItem(name)), key);
  expect(seconds).toBeGreaterThan(0);
  expect(seconds).toBeLessThan(3599);
  await table.openSettings();
  await expect(page.getByText(/^Best time: \d/)).toBeVisible();
});

test('a square is flagged by holding it with a finger', async ({ page }) => {
  await page.goto('/games/minesweeper/');
  const field = page.getByRole('group', { name: 'The minefield.' });
  await field.getByRole('button').first().click();
  const closed = field.getByRole('button', { name: /, closed$/ }).first();
  const place = (await closed.getAttribute('aria-label'))?.replace(', closed', '') ?? '';
  const square = field.getByRole('button', { name: new RegExp(`^${place},`) });
  await square.dispatchEvent('pointerdown', { pointerType: 'touch' });
  await expect(square).toHaveAccessibleName(`${place}, flag`);
  await square.dispatchEvent('pointerup', { pointerType: 'touch' });
  await square.dispatchEvent('click');
  await expect(square).toHaveAccessibleName(`${place}, flag`);
});

test('a move can be taken back', async ({ page }) => {
  const table = new Table(page, 'four-in-a-row');
  await table.open();
  const board = () => table.stage.locator('[role="group"], [role="grid"]').first().innerHTML();
  const before = await board();
  const [column] = await table.buttons();
  if (column) await table.click(column.element);
  await table.advance(2_500);
  expect(await board()).not.toBe(before);
  await table.press(/^take back/i);
  await table.advance(500);
  await expect(table.stage).toContainText('0');
});

test('a harder level is remembered for the next visit', async ({ page }) => {
  const table = new Table(page, 'reversi', 'real');
  await page.goto('/games/reversi/');
  await table.openSettings();
  const hard = page.getByRole('radio', { exact: true, name: 'Hard' });
  await hard.click({ force: true });
  await page.reload();
  await table.openSettings();
  await expect(hard).toBeChecked();
});

test('a challenge is played on the same course and judged', async ({ page }) => {
  await page.clock.install();
  await page.goto('/challenge/?game=gap-glider&level=easy&score=0&seed=99');
  await expect(page.getByText('Score to beat:')).toBeVisible();
  await page.getByRole('button', { exact: true, name: 'Start' }).click();
  await page.clock.runFor(8_000);
  await expect(page.getByText('Exactly the same score').first()).toBeVisible();
});
