import { expect, type Page, test } from '@playwright/test';

import {
  type AccountServiceStub,
  createAccountService,
} from '../src/libraries/utilities/testing/account-service';
import { addAda, connectTo, EMAIL, openMail, PASSWORD, signIn } from './support/account';
import { collectErrors, expectAccessible, expectNoSidewaysScroll } from './support/checks';

const RECORD = 'bentolino:record:nim';
const wins = (win: number) => JSON.stringify({ draw: 0, lose: 0, win });

const setWins = (page: Page, win: number) =>
  page.evaluate(
    ([key, text]) => localStorage.setItem(key as string, text as string),
    [RECORD, wins(win)]
  );

const readWins = (page: Page) =>
  page.evaluate(
    (key) => (JSON.parse(localStorage.getItem(key) ?? '{}') as { win?: number }).win,
    RECORD
  );

/** A photo of 600 by 400: left red, right blue. */
const drawPhoto = async (page: Page) => {
  const address = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 600;
    canvas.height = 400;
    const context = canvas.getContext('2d');
    if (!context) return '';
    context.fillStyle = '#e02020';
    context.fillRect(0, 0, 300, 400);
    context.fillStyle = '#2040e0';
    context.fillRect(300, 0, 300, 400);

    return canvas.toDataURL('image/png');
  });

  return Buffer.from(address.split(',')[1] ?? '', 'base64');
};

let service: AccountServiceStub;

test.beforeEach(async ({ context, page }) => {
  service = createAccountService();
  await connectTo(service, context);
  await page.goto('/sign-in/');
  // Built without the addresses of the account service, see `.env.example`.
  test.skip(
    await page.getByText('Accounts are not open yet').isVisible(),
    'built without accounts'
  );
});

test('an account is made, confirmed and there on every page', async ({ page }) => {
  const errors = collectErrors(page);
  await page.getByRole('link', { name: 'Create an account' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Create an account');
  await page.getByRole('button', { name: 'Create account' }).click();
  // The first mistake has the focus, and every one says what to do.
  await expect(page.getByRole('textbox', { name: 'Your name' })).toBeFocused();
  await expect(page.getByText('Type an email address')).toBeVisible();
  await expect(page.getByText('Use at least 10 characters.')).toBeVisible();
  await expectAccessible(page);

  await page.getByRole('textbox', { name: 'Your name' }).fill('Ada');
  await page.getByLabel('Email address').fill(EMAIL);
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByText(`We sent a link to ${EMAIL}`)).toBeVisible();
  await expectAccessible(page);

  await openMail(service, page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Your profile');
  await expect(page).toHaveURL(/\/profile\/$/);
  await expect(page.getByRole('textbox', { name: 'Your name' })).toHaveValue('Ada');

  await page.goto('/games/nim/');
  await expect(page.getByRole('link', { name: 'Your profile' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('Google asks for a name and the age before anything is kept', async ({ page }) => {
  await page.getByRole('button', { name: 'Continue with Google' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Almost there');
  await expect(page.getByRole('textbox', { name: 'Your name' })).toHaveValue('Grace');
  expect(service.profiles.size).toBe(0);
  await expectAccessible(page);
  await page.getByRole('button', { name: 'Finish my account' }).click();
  await expect(page.getByText(/need to be 16 or older/)).toBeVisible();
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Finish my account' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Your profile');
  expect(service.profiles.size).toBe(1);
});

test('somebody who does not want an account after all leaves nothing behind', async ({ page }) => {
  await page.getByRole('button', { name: 'Continue with Google' }).click();
  await page.getByRole('button', { name: 'No thanks, delete it' }).click();
  await expect(page.getByText('Sign in to see your profile.')).toBeVisible();
  expect(service.people).toEqual([]);
});

test('a link in an email signs in, once', async ({ page }) => {
  addAda(service);
  await page.getByRole('button', { name: 'Email me a link instead' }).click();
  await page.getByLabel('Email address').fill(EMAIL);
  await page.getByRole('button', { name: 'Send me a link' }).click();
  await expect(page.getByText('Open it to sign in.')).toBeVisible();
  const { tokenHash } = service.mails.at(-1) ?? {};
  await openMail(service, page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Your profile');

  await page.goto(`/auth/?token_hash=${tokenHash}&type=email`);
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByText('This link was used before')).toBeVisible();
});

test('the code of an email signs in on the device that asked for it', async ({ page }) => {
  addAda(service);
  await page.goto('/games/nim/');
  await page.getByRole('link', { name: 'Sign in' }).click();
  await page.getByRole('button', { name: 'Email me a link instead' }).click();
  await page.getByLabel('Email address').fill(EMAIL);
  await page.getByRole('button', { name: 'Send me a link' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Check your email');
  await expect(page.getByRole('button', { name: 'Send it again' })).toBeDisabled();
  await expectAccessible(page);
  await expectNoSidewaysScroll(page);
  await page.getByLabel('Code from the email').fill('000000');
  await page.keyboard.press('Enter');
  await expect(page.getByText('This code is not right')).toBeVisible();
  await page.getByLabel('Code from the email').fill(service.mails.at(-1)?.code ?? '');
  await page.keyboard.press('Enter');
  // Back to where they were, with their profile in the header.
  await expect(page).toHaveURL(/\/games\/nim\/$/);
  await expect(page.getByRole('link', { name: 'Your profile' })).toBeVisible();
});

test('nothing gets lost or leaks when somebody is faster than the page', async ({ page }) => {
  let start = () => {};

  const isLoaded = new Promise<void>((resolve) => {
    start = resolve;
  });

  await page.route('**/*.js', async (route) => {
    await isLoaded;
    await route.continue();
  });

  await page.goto('/sign-in/', { waitUntil: 'commit' });
  const email = page.getByLabel('Email address');
  const password = page.getByLabel('Password', { exact: true });
  await email.fill(EMAIL);
  await password.fill(PASSWORD);
  await password.press('Enter');
  await page.waitForTimeout(300);
  expect(page.url()).not.toContain('?');

  start();
  await expect(page.getByRole('link', { name: 'Sign in' })).toBeVisible();
  await page.waitForLoadState('networkidle');
  await expect(email).toHaveValue(EMAIL);
  await expect(password).toHaveValue(PASSWORD);
});

test('a wrong password is refused, and a forgotten one replaced', async ({ page }) => {
  addAda(service);
  await page.getByLabel('Email address').fill(EMAIL);
  await page.getByLabel('Password', { exact: true }).fill('not this one');
  await page.getByRole('main').getByRole('button', { exact: true, name: 'Sign in' }).click();
  await expect(page.getByText('The email address or the password is not right.')).toBeVisible();

  await page.getByRole('link', { name: 'Forgot your password?' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Forgot your password?');
  await page.getByLabel('Email address').fill(EMAIL);
  await page.getByRole('button', { name: 'Send me a link' }).click();
  await expect(page.getByText(`If there is an account for ${EMAIL}`)).toBeVisible();
  await openMail(service, page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Choose a new password');
  await page.getByLabel('New password').fill('five words in a row');
  await page.getByRole('button', { name: 'Save password' }).click();
  await expect(
    page.getByText('Your new password is saved. Other devices are signed out.')
  ).toBeVisible();
  expect(service.people[0]?.password).toBe('five words in a row');
});

test('a photo is cut out, saved, shown and removed', async ({ page }) => {
  const { id } = addAda(service);
  await signIn(page);
  await page.locator('input[type="file"]').setInputFiles({
    buffer: await drawPhoto(page),
    mimeType: 'image/png',
    name: 'photo.png',
  });

  const area = page.getByRole('button', { name: /^Photo\./ });
  await expect(area).toBeVisible();
  await expectAccessible(page);
  await expectNoSidewaysScroll(page);

  const colourAt = (part: number) =>
    area.locator('canvas').evaluate((canvas: HTMLCanvasElement, place) => {
      const [red = 0, , blue = 0] =
        canvas.getContext('2d')?.getImageData(canvas.width * place, 300, 1, 1).data ?? [];

      return red > blue ? 'red' : 'blue';
    }, part);

  // The middle of the photo: half and half.
  expect([await colourAt(0.4), await colourAt(0.6)]).toEqual(['red', 'blue']);

  // Dragged to the right it shows more of the left.
  const box = await area.boundingBox();
  if (!box) throw new Error('There is no photo to drag');
  const middle = box.y + box.height / 2;
  await page.mouse.move(box.x + box.width * 0.3, middle);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.55, middle, { steps: 5 });
  await page.mouse.up();
  await expect.poll(() => colourAt(0.65)).toBe('red');

  // And back, with the keyboard.
  await area.focus();
  for (let count = 0; count < 9; count += 1) await page.keyboard.press('ArrowRight');
  await expect.poll(() => colourAt(0.4)).toBe('blue');
  await page.getByLabel('Zoom').fill('2');
  await page.getByRole('button', { name: 'Turn' }).click();
  await page.getByRole('button', { name: 'Save photo' }).click();
  await expect(page.getByText('Your photo is saved.')).toBeVisible();
  await expect(page.getByRole('img', { name: 'Your photo' })).toBeVisible();
  expect(service.photos.get(id)?.subarray(0, 2)).toEqual(Buffer.from([0xff, 0xd8]));
  await expect(page.getByRole('banner').locator('img')).toBeVisible();

  await page.getByRole('button', { name: 'Remove photo' }).click();
  await expect(page.getByText('Your photo is removed.')).toBeVisible();
  expect(service.photos.size).toBe(0);
});

test('a file that is no photo is refused', async ({ page }) => {
  addAda(service);
  await signIn(page);
  await page
    .locator('input[type="file"]')
    .setInputFiles({ buffer: Buffer.from('hello'), mimeType: 'image/png', name: 'photo.png' });
  await expect(page.getByText('This file cannot be opened as a photo.')).toBeVisible();
});

test('details and the email address can be changed', async ({ page }) => {
  addAda(service);
  await signIn(page);
  await expectAccessible(page);
  await expectNoSidewaysScroll(page);
  await page.getByRole('textbox', { name: 'Your name' }).fill('Adele');
  await page.getByRole('button', { name: 'Crown' }).click();
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText('Your changes are saved.')).toBeVisible();

  await page.getByLabel('New email address').fill('adele@example.com');
  await page.getByRole('button', { name: 'Change address' }).click();
  await expect(page.getByText('The address changes after you open')).toBeVisible();
  await openMail(service, page);
  await expect(page.getByText('You sign in with adele@example.com.')).toBeVisible();
  await page.goto('/settings/');
  await expect(page.getByRole('heading', { name: 'Adele' })).toBeVisible();
});

test('results of two devices come together, and leave with the person', async ({
  browser,
  page,
}) => {
  addAda(service);
  await setWins(page, 3);
  await signIn(page);

  const laptop = await browser.newContext();
  await connectTo(service, laptop);
  const other = await laptop.newPage();
  await signIn(other);
  expect(await readWins(other)).toBe(3);
  await setWins(other, 5);
  await other.getByRole('button', { name: 'Save now' }).click();
  await expect(other.getByText('All your results are in your account.')).toBeVisible();

  await setWins(page, 4);
  await page.reload();
  await expect.poll(() => readWins(page)).toBe(6);
  await expect(page.getByText('All your results are in your account.')).toBeVisible();

  await page.getByRole('button', { exact: true, name: 'Sign out' }).click();
  await expect(page.getByText('You are signed out.')).toBeVisible();
  expect(await readWins(page)).toBeUndefined();
  await laptop.close();
});

test('results of somebody without an account come with an invitation', async ({ page }) => {
  addAda(service);
  await page.goto('/results/');
  await setWins(page, 3);
  await page.reload();
  await expect(page.getByText('These results are only in this browser.')).toBeVisible();
  await page.getByRole('link', { name: 'Save them in a free account' }).click();
  await expect(page).toHaveURL(/\/sign-up\/$/);

  await page.getByRole('main').getByRole('link', { name: 'Sign in' }).click();
  // Both pages ask for the same, so typing too soon would be on the page that is being left.
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sign in');
  await page.getByLabel('Email address').fill(EMAIL);
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByRole('main').getByRole('button', { exact: true, name: 'Sign in' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Your results');
  await expect(page.getByText('These results are only in this browser.')).toBeHidden();
});

test('without a connection nothing is lost', async ({ page }) => {
  addAda(service);
  await signIn(page);
  service.isDown = true;
  await setWins(page, 2);
  await page.getByRole('button', { exact: true, name: 'Sign out' }).click();
  await expect(page.getByText('If you sign out now, they are lost.')).toBeVisible({
    timeout: 30_000,
  });
  await page.getByRole('button', { name: 'Stay signed in' }).click();
  service.isDown = false;
  await page.getByRole('button', { name: 'Save now' }).click();
  await expect(page.getByText('All your results are in your account.')).toBeVisible();
  expect(JSON.stringify([...service.saves.values()])).toContain('win');
});

test('an account is deleted for good, after a question', async ({ page }) => {
  addAda(service);
  await setWins(page, 2);
  await signIn(page);
  await page.getByRole('button', { name: 'Delete my account' }).click();
  await page.getByRole('button', { name: 'Yes, delete my account' }).click();
  await expect(page.getByText('Sign in to see your profile.')).toBeVisible();
  expect([service.people.length, service.profiles.size, service.saves.size]).toEqual([0, 0, 0]);
  expect(await readWins(page)).toBe(2);
});
