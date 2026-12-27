import { expect, type Page, test } from '@playwright/test';

import { expectNoSidewaysScroll, expectRoomAroundMessage } from './support/checks';

/** Both sides of every step in the width of the header, and the usual sizes of phones and tablets. */
const WIDTHS = [
  320, 360, 390, 430, 479, 480, 599, 600, 680, 719, 720, 768, 820, 1024, 1151, 1152, 1280,
];

const bottomOf = async (page: Page, name: string) => {
  const box = await page.getByRole('group', { name }).first().boundingBox();

  return box ? box.y + box.height : Number.POSITIVE_INFINITY;
};

test('the menu fits at every width', async ({ page }) => {
  await page.goto('/about/');

  for (const width of WIDTHS) {
    await page.setViewportSize({ height: 800, width });
    await expectNoSidewaysScroll(page);
  }
});

test('the board is in sight on a phone, and the rules are one press away', async ({ page }) => {
  await page.setViewportSize({ height: 844, width: 390 });
  await page.goto('/games/checkers/');
  expect(await bottomOf(page, 'Checkers board')).toBeLessThan(844);

  await page.getByRole('button', { name: 'How to play' }).click();
  const rules = page.locator('[popover]').filter({ hasText: 'How to play' });
  await expect(rules).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(rules).toBeHidden();
});

test('the whole board fits on a phone that is held sideways', async ({ page }) => {
  await page.setViewportSize({ height: 390, width: 844 });
  await page.goto('/games/checkers/');
  expect(await bottomOf(page, 'Checkers board')).toBeLessThanOrEqual(390);
});

test('the arrows on a phone stand the way they point', async ({ page }) => {
  await page.setViewportSize({ height: 844, width: 390 });
  await page.goto('/games/snake-run/');
  await page.getByRole('button', { name: /^Start/ }).click();

  const boxOf = async (name: string) => {
    const box = await page.getByRole('button', { exact: true, name }).boundingBox();
    if (!box) throw new Error(`There is no button ${name}`);

    return box;
  };

  const [north, west, south, east] = [
    await boxOf('Up'),
    await boxOf('Left'),
    await boxOf('Down'),
    await boxOf('Right'),
  ];

  expect(north.y + north.height).toBeLessThanOrEqual(south.y);
  expect(west.x + west.width).toBeLessThanOrEqual(south.x);
  expect(south.x + south.width).toBeLessThanOrEqual(east.x);
  expect(Math.min(north.width, north.height)).toBeGreaterThanOrEqual(44);
});

/** With the rules unfolded, the result can be anywhere on the screen, also right at the top. */
const SCREENS = [
  { height: 568, width: 320 },
  { height: 700, width: 360 },
  { height: 844, width: 390 },
  { height: 360, width: 740 },
  { height: 1024, width: 768 },
  { height: 768, width: 1366 },
];

for (const screen of SCREENS) {
  for (const share of [0, 0.85, 0.9, 1]) {
    const place = `${screen.width} by ${screen.height}, scrolled ${share * 100}%`;

    test(`the message and the result stay apart at ${place}`, async ({ page }, testInfo) => {
      test.skip(testInfo.project.name === 'phone', 'the sizes are the same there');
      await page.setViewportSize(screen);
      await page.goto('/games/hangman/');
      const start = page.getByRole('button', { name: /^start/i });
      if (await start.count()) await start.click();

      await page.evaluate((part) => {
        for (const fold of document.querySelectorAll('main details:last-of-type'))
          (fold as HTMLDetailsElement).open = true;
        document.documentElement.style.scrollBehavior = 'auto';
        window.scrollTo(0, (document.documentElement.scrollHeight - innerHeight) * part);
      }, share);

      const result = page.locator('[data-result-panel]');

      // The first keys can come before the page listens.
      await expect(async () => {
        for (const letter of 'zxqjvkwybfgphmdcultrnsioae') {
          if (await result.count()) break;
          await page.keyboard.press(letter);
        }

        await expect(result).toBeVisible({ timeout: 1_000 });
      }).toPass();

      expect(await expectRoomAroundMessage(page), 'there is a message').toBe(true);
    });
  }
}
