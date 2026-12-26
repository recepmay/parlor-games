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
