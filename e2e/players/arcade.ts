import { stepDuration } from '@/components/modules/pattern-echo/pattern-echo.logic';

import { memoryOf, ONWARDS, type Player } from './player';

/** Holds a key down for the whole run. */
export const holding = (key: string, pace: number): Player => ({
  pace,
  takeTurn: async (table, turn) => {
    if (await table.press(ONWARDS)) return;
    if (turn < 3) await table.page.keyboard.down(key);
  },
});

/** Presses a key and lets go again, turn by turn. */
export const pumping = (key: string, pace: number): Player => ({
  pace,
  patience: 400,
  takeTurn: (table, turn) =>
    turn % 2 === 0 ? table.page.keyboard.down(key) : table.page.keyboard.up(key),
});

/** Launches the ball and keeps moving the paddle. */
export const brickPlayer: Player = {
  pace: 500,
  patience: 400,
  takeTurn: async (table, turn) => {
    if (turn % 3 === 0) await table.pressKey(' ');
    await table.pressKey(table.pick(['ArrowLeft', 'ArrowRight']));
  },
};

/** Creeps while the dragon sleeps and stands still as soon as it stirs. */
export const thief: Player = {
  pace: 100,
  patience: 600,
  plays: 'to win',
  takeTurn: async (table) => {
    if (await table.press(ONWARDS)) return;
    const isSafe = (await table.text()).includes('Fast asleep');
    if (isSafe) await table.page.keyboard.down(' ');
    else await table.page.keyboard.up(' ');
  },
};

/** Hits everything that can be hit, except bombs and sick moles. */
export const moleHunter: Player = {
  pace: 100,
  patience: 500,
  plays: 'to win',
  takeTurn: async (table) => {
    if (await table.press(ONWARDS)) return;
    const [hole] = await table.labels(/, (golden )?mole$/);
    const number = hole && /\d/.exec(hole)?.[0];
    if (number) await table.pressKey(number);
  },
};

export const sharpshooter: Player = {
  pace: 300,
  patience: 300,
  plays: 'to win',
  takeTurn: async (table) => {
    if (await table.press(ONWARDS)) return;
    const target = table.stage.locator('[aria-label^="Target, "]').first();
    if ((await target.count()) === 0) return;
    // It can be gone before the shot arrives. That is a miss and not a fault.
    await target.dispatchEvent('pointerdown', {}, { timeout: 500 }).catch(() => undefined);
    await target.dispatchEvent('click', {}, { timeout: 500 }).catch(() => undefined);
  },
};

/** Waits for the sign, and is there at once. */
export const fastPlayer: Player = {
  pace: 100,
  patience: 500,
  takeTurn: async (table) => {
    const text = await table.text();
    if (/Go!|Press now!/.test(text)) await table.pressKey(/Go!/.test(text) ? 'a' : ' ');
    else if (!/wait/i.test(text)) await table.press(/^(start|next|see|play the|\d+ ms|too soon)/i);
  },
};

/** Both players drive at the puck and go back to their goal, a little to the side each time. */
const HOCKEY_PLAN = [
  ['w', 'ArrowDown'],
  ['a', 'ArrowRight'],
  ['w', 'ArrowDown'],
  ['s', 'ArrowUp'],
  ['d', 'ArrowLeft'],
] as const;

export const hockeyPlayers: Player = {
  pace: 100,
  patience: 900,
  takeTurn: async (table, turn) => {
    if (await table.press(/^start/i)) return;
    const keys = HOCKEY_PLAN[turn % HOCKEY_PLAN.length] ?? [];
    for (const key of keys) await table.page.keyboard.down(key);
    await table.advance(200 + Math.round(table.random() * 400));
    for (const key of keys) await table.page.keyboard.up(key);
  },
};

const echoMemory = memoryOf<{ isPaused: boolean; seen: string[]; shown: number }>(() => ({
  isPaused: false,
  seen: [],
  shown: 1,
}));

/** Waits for the first light, looks once at each light that follows, and plays the pattern back. */
export const patternPlayer: Player = {
  pace: 50,
  patience: 2_000,
  plays: 'to win',
  startsAlone: true,
  takeTurn: async (table) => {
    const memory = echoMemory(table);

    if (!memory.isPaused) {
      // On a slow machine a light would be out again before it is looked at.
      memory.isPaused = true;
      await table.pause();
      await table.press(/^start$/i);
    }

    const readLight = () =>
      table.stage
        .locator('button[class*="_lit"]')
        .evaluateAll((pads) => pads[0]?.getAttribute('aria-label') ?? null);

    if (memory.seen.length === 0) {
      const first = await readLight();
      if (!first) return;
      memory.seen.push(first);
      const step = stepDuration('medium', memory.shown);

      while (memory.seen.length < memory.shown) {
        await table.advance(step);
        memory.seen.push((await readLight()) ?? '');
      }

      await table.advance(step);
    }

    for (const pad of memory.seen) {
      await table.press(new RegExp(`^${pad}$`));
      await table.advance(120);
    }

    memory.seen = [];
    memory.shown += 1;
    // The last pad that was pressed is out again before the next pattern starts.
    await table.advance(300);
  },
};
