import { type BrowserContext, expect, type Page, test } from '@playwright/test';

import { GAMES, type GameSlug } from '@/libraries/constants/games';

import { PLAYERS } from './players';
import { collectErrors, expectNoSidewaysScroll } from './support/checks';
import { Table } from './support/table';

/** Two tabs of one browser that find each other without the internet, see `choose-room-network.ts`. */
const ROOM = '/room/?network=local';

async function enter(context: BrowserContext, address: string, name: string): Promise<Page> {
  const page = await context.newPage();
  await page.goto(address);
  await page.getByLabel('Your name').fill(name);

  return page;
}

/** Ada makes a room for this game and Ben joins it with the code. */
async function meet(context: BrowserContext, slug: GameSlug) {
  const ada = await enter(context, `${ROOM}&game=${slug}`, 'Ada');
  await ada.getByRole('button', { name: 'Create a room' }).click();

  const code = await ada
    .getByText(/^[A-Z0-9]{6}$/)
    .first()
    .innerText();

  const ben = await enter(context, ROOM, 'Ben');
  await ben.getByLabel('Room code').fill(code);
  await ben.getByRole('button', { exact: true, name: 'Join' }).click();
  await expect(ada.getByText('Ben').first()).toBeVisible();

  return { ada, ben, code };
}

for (const { slug } of GAMES.filter(({ modes }) => modes.includes('online'))) {
  test(`${slug} is played by two people in a room`, async ({ context }) => {
    const { ada, ben } = await meet(context, slug);
    const errors = [...collectErrors(ada), ...collectErrors(ben)];
    await ada.getByRole('button', { name: 'Start match' }).click();
    const tables = [new Table(ada, slug, 'real'), new Table(ben, slug, 'real')];

    for (const table of tables) await expect(table.stage).toBeVisible();

    for (let turn = 0; turn < 8; turn++) {
      for (const table of tables) {
        if (await table.isOver()) continue;
        await PLAYERS[slug].takeTurn(table, turn).catch(() => undefined);
        await table.advance(150);
      }
    }

    for (const table of tables) {
      await expect(table.stage).not.toBeEmpty();
      await expectNoSidewaysScroll(table.page);
    }

    expect(errors).toEqual([]);
  });
}

test('both see the same end, and can play once more', async ({ context }) => {
  const { ada, ben } = await meet(context, 'four-in-a-row');
  await ada.getByRole('button', { name: 'Start match' }).click();

  const drop = async (page: Page, column: number) => {
    const button = page.locator('section[data-keeps-colours] button').nth(column);
    await expect(button).toBeEnabled();
    await button.click({ force: true });
  };

  for (let round = 0; round < 4; round++) {
    await drop(ada, 2);
    if (round < 3) await drop(ben, 3);
  }

  const resultOf = (page: Page) => page.locator('section[aria-live="polite"][tabindex]');
  await expect(resultOf(ada)).toContainText('You won!');
  await expect(resultOf(ben)).toContainText('You lost');
  await resultOf(ada).getByRole('button', { name: 'Play again' }).click();
  await expect(resultOf(ada)).toHaveCount(0);
  await expect(resultOf(ben)).toHaveCount(0);
});

test('friends can chat', async ({ context }) => {
  const { ada, ben } = await meet(context, 'nim');
  await ada.getByRole('button', { name: 'Start match' }).click();

  for (const page of [ada, ben]) {
    const open = page.getByRole('button', { name: /^Chat/ });
    if (await open.first().isVisible()) await open.first().click();
  }

  await ada.getByLabel('Message', { exact: true }).fill('Good luck');
  await ada.getByRole('button', { name: 'Send message' }).click();
  await expect(ben.getByRole('log')).toContainText('Good luck');
});

test('strangers find each other, and can only send reactions', async ({ context }) => {
  const ada = await enter(context, `${ROOM}&game=nim`, 'Ada');
  await ada.getByRole('button', { name: 'Find an opponent' }).click();
  const ben = await enter(context, `${ROOM}&game=nim`, 'Ben');
  await ben.getByRole('button', { name: 'Find an opponent' }).click();
  for (const page of [ada, ben])
    await expect(page.locator('section[data-keeps-colours]')).toBeVisible({ timeout: 40_000 });
  await expect(ada.getByLabel('Message', { exact: true })).toHaveCount(0);
});

test('a refresh brings somebody back into the match', async ({ context }) => {
  const { ada, ben } = await meet(context, 'nim');
  await ada.getByRole('button', { name: 'Start match' }).click();
  await expect(ben.locator('section[data-keeps-colours]')).toBeVisible();
  await ben.reload();
  await expect(ben.locator('section[data-keeps-colours]')).toBeVisible({ timeout: 30_000 });
});

test('a code that does not exist is explained', async ({ context }) => {
  const page = await enter(context, ROOM, 'Ada');
  await page.getByLabel('Room code').fill('hello');
  await page.getByRole('button', { exact: true, name: 'Join' }).click();
  await expect(page.getByText('That is not a room code.')).toBeVisible();
  await page.getByLabel('Room code').fill('ZZZZZZ');
  await page.getByRole('button', { exact: true, name: 'Join' }).click();
  await expect(page.getByText('No room is open with that code.')).toBeVisible({ timeout: 40_000 });
});
