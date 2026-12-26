import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

const RECORD = '{"draw":0,"lose":1,"win":3}';

test('a theme is used at once, on every page and after a reload', async ({ page }) => {
  await page.goto('/settings/');
  await page.getByRole('radio', { name: 'Matcha' }).dispatchEvent('click');
  await page
    .getByRole('main')
    .getByRole('radio', { exact: true, name: 'Light' })
    .dispatchEvent('click');
  const html = page.locator('html');
  await expect(html).toHaveAttribute('data-palette', 'matcha');
  await expect(html).toHaveAttribute('data-theme', 'light');
  await page.goto('/games/nim/');
  await expect(html).toHaveAttribute('data-palette', 'matcha');
  await expect(html).toHaveAttribute('data-theme', 'light');
});

test('results can be saved as a file, deleted and loaded again', async ({ page }, testInfo) => {
  await page.goto('/settings/');
  await page.evaluate((record) => localStorage.setItem('bentolino:record:nim', record), RECORD);
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save a copy' }).click();
  const file = testInfo.outputPath('copy.json');
  await (await download).saveAs(file);
  expect(readFileSync(file, 'utf8')).toContain('bentolino:record:nim');

  await page.getByRole('button', { name: 'Delete my results' }).click();
  await page.getByRole('button', { name: 'Yes, delete everything' }).click();
  await expect(page.getByText('Everything is deleted.')).toBeVisible();
  const readRecord = () => page.evaluate(() => localStorage.getItem('bentolino:record:nim'));
  expect(await readRecord()).toBeNull();

  await page.locator('input[type="file"]').setInputFiles(file);
  await expect(page.getByText('Your copy is loaded.')).toBeVisible();
  expect(await readRecord()).toBe(RECORD);
});

test('a file that is something else is refused', async ({ page }) => {
  await page.goto('/settings/');

  await page.locator('input[type="file"]').setInputFiles({
    buffer: Buffer.from('{"hello":"world"}'),
    mimeType: 'application/json',
    name: 'other.json',
  });

  await expect(page.getByText('This file is not a copy of Bentolino results.')).toBeVisible();
});

test('results move to another device with a code', async ({ context, page }) => {
  await page.goto('/settings/?network=local');
  await page.evaluate((record) => localStorage.setItem('bentolino:record:nim', record), RECORD);
  await page.getByRole('button', { name: 'Send from this device' }).click();
  const code = page.getByText(/^[A-Z0-9]{6}$/).first();
  await expect(code).toBeVisible();

  const other = await context.newPage();
  await other.goto('/settings/?network=local');
  await other.getByLabel('Code from the other device').fill(await code.innerText());
  await other.getByRole('button', { name: 'Get results' }).click();
  await other.getByRole('button', { name: 'Yes, replace them' }).click();
  await expect(other.getByText('Your results are on this device now.')).toBeVisible();
  await expect(page.getByText('Your results are on the other device now.')).toBeVisible();
});
