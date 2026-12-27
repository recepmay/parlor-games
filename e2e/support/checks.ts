import { expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const AXE = readFileSync(join(process.cwd(), 'node_modules/axe-core/axe.min.js'), 'utf8');

/** What the browser reports about files it could not load says nothing about the game itself. */
const NETWORK_MESSAGE = /Failed to load resource|ERR_|net::/;

/** Collects what goes wrong on a page. Look at the list at the end of the test. */
export function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  page.on('console', (message) => {
    if (message.type() === 'error' && !NETWORK_MESSAGE.test(message.text())) {
      errors.push(message.text());
    }
  });

  return errors;
}

/** The checks of axe for WCAG 2.2 AA, on the page as it is shown now. */
export async function expectAccessible(page: Page) {
  await page.evaluate(AXE);

  const violations = await page.evaluate(async () => {
    const { axe } = window as unknown as {
      axe: {
        run: (
          options: object
        ) => Promise<{ violations: { id: string; nodes: { html: string }[] }[] }>;
      };
    };

    const { violations: found } = await axe.run({
      runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
    });

    return found.map(({ id, nodes }) => `${id}: ${nodes[0]?.html.slice(0, 160)}`);
  });

  expect(violations).toEqual([]);
}

export async function expectNoSidewaysScroll(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth
  );

  expect(overflow, 'the page is wider than the screen').toBeLessThanOrEqual(0);
}

/** Less than this between two panels looks like a mistake. */
const LEAST_ROOM = 8;

/** The message at the end of a match leaves some room to the result, wherever that stands. */
export async function expectRoomAroundMessage(page: Page) {
  const measure = () =>
    page.evaluate(() => {
      const message = document.querySelector('[data-outcome-message]');
      const result = document.querySelector('[data-result-panel]');
      if (!message || !result) return null;
      // Both may still be moving to their place, so what counts is where the message ends up.
      const root = message.getBoundingClientRect();
      const card = message.firstElementChild?.getBoundingClientRect() ?? root;
      const ground = Number.parseFloat(getComputedStyle(message).paddingBlockEnd);
      const panel = result.getBoundingClientRect();

      return Math.max(
        panel.top - (root.bottom - ground),
        root.top - panel.bottom,
        panel.left - card.right,
        card.left - panel.right
      );
    });

  if ((await measure()) === null) return false;
  // The page may be moving at this moment. The message follows in the next picture.
  await expect
    .poll(measure, { message: 'room around the message', timeout: 1_000 })
    .toBeGreaterThanOrEqual(LEAST_ROOM);

  return true;
}
