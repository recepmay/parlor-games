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
