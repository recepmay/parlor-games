import { expect, type Page, test } from '@playwright/test';

import type { PlayMode } from '@/types/game';

import { type GameMeta, GAMES } from '@/libraries/constants/games';

import { PLAYERS } from './players';
import { DEFAULT_PACE, DEFAULT_PATIENCE } from './players/player';
import { collectErrors, expectNoSidewaysScroll, expectRoomAroundMessage } from './support/checks';
import { Table } from './support/table';

/** The first thing that has to be pressed in many games. */
const START = /^(start|begin|play$)/i;

async function playToTheEnd(table: Table) {
  const {
    pace = DEFAULT_PACE,
    patience = DEFAULT_PATIENCE,
    startsAlone,
    takeTurn,
  } = PLAYERS[table.slug];

  if (!startsAlone) await table.press(START);
  await table.advance(200);

  for (let turn = 0; turn < patience && !(await table.isOver()); turn++) {
    await takeTurn(table, turn);
    await table.advance(pace);
  }

  await expect(table.result, 'the game ends with a result').toBeVisible();
  await expectRoomAroundMessage(table.page);
  // Whatever still moves comes to rest.
  await table.advance(2_000);
}

const readRecord = (page: Page, slug: string) =>
  page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key) ?? 'null') as null | Record<string, number>,
    `bentolino:record:${slug}`
  );

const isPersonal = ({ modes: [mode] }: GameMeta) => mode === 'cpu' || mode === 'solo';

for (const game of GAMES) {
  test.describe(game.slug, () => {
    test('is played to the end, counted and played again', async ({ page }) => {
      const errors = collectErrors(page);
      const table = new Table(page, game.slug);
      await table.open();
      await playToTheEnd(table);
      await expectNoSidewaysScroll(page);

      if (isPersonal(game)) {
        const record = await readRecord(page, game.slug);
        expect(
          record && Object.values(record).reduce((sum, count) => sum + (count || 0), 0)
        ).toBeGreaterThan(0);
        if (PLAYERS[game.slug].plays === 'to win') expect(record?.win).toBe(1);
      } else {
        expect(await readRecord(page, game.slug), 'nobody owns a shared result').toBeNull();
      }

      await table.result.getByRole('button', { name: 'Play again' }).click();
      await table.advance(500);
      await expect(table.result).toHaveCount(0);
      expect(errors).toEqual([]);
    });

    test('starts in every way it can be played', async ({ page }) => {
      const errors = collectErrors(page);
      const table = new Table(page, game.slug);
      await table.open();

      const ways = game.modes.filter(
        (mode): mode is Exclude<PlayMode, 'online'> => mode !== 'online'
      );

      for (const mode of ways) {
        await page.evaluate(([key, preference]) => localStorage.setItem(key, preference), [
          `bentolino:preference:${game.slug}`,
          JSON.stringify({ difficulty: 'hard', mode }),
        ] as const);

        await page.reload();
        await table.sitDown();
        if (!PLAYERS[game.slug].startsAlone) await table.press(START);

        for (let turn = 0; turn < 5 && !(await table.isOver()); turn++) {
          await PLAYERS[game.slug].takeTurn(table, turn).catch(() => undefined);
          await table.advance(300);
        }

        await expect(table.stage).not.toBeEmpty();
        await expectNoSidewaysScroll(page);
      }

      expect(errors).toEqual([]);
    });
  });
}
