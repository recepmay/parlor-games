import type { Table } from '../support/table';

import { trySomething } from './anybody';
import { memoryOf, ONWARDS, type Player } from './player';

/** Presses a random one of the buttons with such a name. */
const choosingFrom = (pattern: RegExp, pace: number, patience = 300): Player => ({
  pace,
  patience,
  takeTurn: async (table) => {
    if (await table.press(ONWARDS)) return;
    const options = (await table.buttons()).filter(({ name }) => pattern.test(name));
    if (options.length > 0) await table.click(table.pick(options).element);
    else await trySomething(table);
  },
});

/** Moves to a square that can be reached, and otherwise picks up a piece that can move. */
export const checkersPlayer: Player = {
  pace: 700,
  patience: 700,
  takeTurn: async (table) => {
    const buttons = await table.buttons();
    const targets = buttons.filter(({ name }) => name.includes('can move here'));
    const pieces = buttons.filter(({ name }) => /can move$/.test(name));
    const options = targets.length > 0 ? targets : pieces;
    if (options.length > 0) await table.click(table.pick(options).element);
  },
};

/** Runs straight on most of the time, and goes around a wall otherwise. */
export const wallRacer: Player = {
  pace: 900,
  takeTurn: async (table) => {
    const steps = table.stage.getByRole('button', { name: /^move to/i });
    const count = await steps.count();
    if (count === 0) return;
    const choice = table.chance(0.7) ? 0 : Math.floor(table.random() * count);
    await steps.nth(choice).dispatchEvent('click');
  },
};

export const reversiPlayer = choosingFrom(/legal move/i, 700);

const seaMemory = memoryOf(() => ({ hasFleet: false, shots: 0 }));

/** Lets the game place the fleet and then shoots in a pattern that leaves no gap for a ship. */
export const admiral: Player = {
  pace: 900,
  patience: 500,
  takeTurn: async (table) => {
    const memory = seaMemory(table);

    if (!memory.hasFleet) {
      memory.hasFleet = await table.press(/^(randomise|place randomly)/i);

      return;
    }

    if (await table.press(/^(ready|start the battle|i am|continue)/i)) return;

    const cells = table.stage.locator(
      'button[aria-disabled="false"], button[aria-label^="Fire at"]:not([disabled])'
    );

    const count = await cells.count();
    if (count > 0) await table.click(cells.nth((memory.shots++ * 7) % count));
  },
};

const cardMemory = memoryOf(() => new Map<string, string>());

/** Never forgets a card. */
export const pairFinder: Player = {
  pace: 1_300,
  patience: 200,
  plays: 'to win',
  takeTurn: async (table) => {
    const known = cardMemory(table);
    const labels = await table.labels(/^Card \d+/);

    const hidden = labels
      .filter((label) => label.includes('face down'))
      .map((label) => /\d+/.exec(label)?.[0] ?? '');

    const partnerOf = (card: string) =>
      hidden.find(
        (other) => other !== card && known.has(card) && known.get(other) === known.get(card)
      );

    const turnOver = async (card: string) => {
      await table.press(new RegExp(`^Card ${card}\\b`));
      await table.advance(150);
      const [label] = await table.labels(new RegExp(`^Card ${card}:`));
      if (label) known.set(card, label.split(': ')[1] ?? '');
    };

    const first =
      hidden.find((card) => partnerOf(card)) ??
      hidden.find((card) => !known.has(card)) ??
      hidden[0];

    if (!first) return;
    await turnOver(first);
    const unknown = hidden.find((card) => card !== first && !known.has(card));
    const second = partnerOf(first) ?? unknown ?? hidden.find((card) => card !== first);
    if (second) await turnOver(second);
  },
};

/** Cuts from the top to the bottom, a little beside the middle. */
export const cutter: Player = {
  pace: 700,
  patience: 80,
  takeTurn: async (table) => {
    if (await table.press(ONWARDS)) return;
    await dragOver(table, table.stage.locator('svg[aria-label]').first());
    await table.press(/^(cut|confirm|lock)/i);
  },
};

async function dragOver(table: Table, picture: ReturnType<Table['stage']['locator']>) {
  await picture.scrollIntoViewIfNeeded();
  const box = await picture.boundingBox();
  if (!box) return;
  const { mouse } = table.page;
  const horizontal = box.x + box.width * (0.4 + table.random() * 0.2);
  await mouse.move(horizontal, box.y + 4);
  await mouse.down();
  await mouse.move(horizontal + 8, box.y + box.height / 2, { steps: 3 });
  await mouse.move(horizontal + 10, box.y + box.height - 4, { steps: 3 });
  await mouse.up();
}

/** Drops a pin somewhere on the land and locks it. */
export const pinDropper: Player = {
  pace: 700,
  patience: 60,
  takeTurn: async (table) => {
    if (await table.press(/^(start|next|see)/i)) return;
    const map = table.stage.locator('svg').first();
    await map.scrollIntoViewIfNeeded();
    const box = await map.boundingBox();
    if (!box) return;

    await table.page.mouse.click(
      box.x + box.width * (0.2 + table.random() * 0.6),
      box.y + box.height * (0.2 + table.random() * 0.4)
    );

    await table.advance(200);
    await table.press(/^lock/i);
  },
};

/** Reads the name of every place, so finds them all. */
export const mapExpert: Player = {
  pace: 900,
  patience: 120,
  plays: 'to win',
  takeTurn: async (table) => {
    if (await table.press(/^(next|see|europe)/i)) return;
    const name = /Find (.+)/.exec(await table.text())?.[1]?.trim();
    if (!name) return;

    const place = table.stage
      .locator('svg [role="button"]')
      .and(table.page.getByLabel(name, { exact: true }));

    if ((await place.count()) > 0) await place.first().dispatchEvent('click');
  },
};

/** Nobody draws and nobody guesses: every round ends when its time is up. */
export const doodler: Player = {
  pace: 20_000,
  patience: 60,
  takeTurn: (table) => table.press(ONWARDS),
};
