import type { Table } from '../support/table';

import { type Player } from './player';

const LEADS_ON =
  /^(next|continue|see|submit|lock|ready|confirm|guess|deal|done|check|start|play|go)/i;

const GUESSES = ['time', 'house', 'water', 'apple', 'river', 'dog', 'paris', '10', '42', '7'];
const KEYS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Enter'];

/** Somebody who has not read the rules, but presses and types whatever can be pressed and typed. */
export async function trySomething(table: Table) {
  if (table.chance(0.75) && (await table.type(table.pick(GUESSES)))) return;
  const buttons = await table.buttons();
  const onwards = buttons.find(({ name }) => LEADS_ON.test(name));

  if (onwards && table.chance(0.67)) {
    await table.click(onwards.element);
  } else if (buttons.length > 0) {
    await table.click(table.pick(buttons).element);
  } else {
    await table.pressKey(table.pick(KEYS));
  }
}

export const anybody: Player = { takeTurn: trySomething };

/** Presses these keys in a random order. For the arcade games. */
export const pressing = (keys: readonly string[], pace: number, patience = 400): Player => ({
  pace,
  patience,
  takeTurn: (table) => table.pressKey(table.pick(keys)),
});

/** Presses one key every so many turns. For the games with one button. */
export const pressingEvery = (key: string, turns: number, pace: number): Player => ({
  pace,
  patience: 500,
  takeTurn: async (table, turn) => {
    if (turn % turns === 0) await table.pressKey(key);
  },
});
