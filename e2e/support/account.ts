import { type BrowserContext, expect, type Page } from '@playwright/test';

import {
  type AccountServiceStub,
  SERVICE_ADDRESS,
} from '../../src/libraries/utilities/testing/account-service';

export const EMAIL = 'ada@example.com';
export const PASSWORD = 'four words in a row';

export function addAda(service: AccountServiceStub) {
  const person = service.addPerson({ email: EMAIL, isConfirmed: true, password: PASSWORD });
  service.profiles.set(person.id, { name: 'Ada', photo_updated_at: null, picture: null });

  return person;
}

/** Every request for the account service goes to the stand-in. Two browsers can share one. */
export async function connectTo(service: AccountServiceStub, context: BrowserContext) {
  await context.route(`${SERVICE_ADDRESS}/**`, async (route) => {
    const request = route.request();

    if (service.isDown) {
      await route.abort('internetdisconnected');

      return;
    }

    const { body, headers, status } = service.handle({
      body: request.postDataBuffer(),
      headers: request.headers(),
      method: request.method(),
      url: request.url(),
    });

    await route.fulfill({ body: body ?? undefined, headers, status });
  });
}

/** Opens the link of the newest email the way an email program does. */
export async function openMail(service: AccountServiceStub, page: Page) {
  const mail = service.mails.at(-1);
  await page.goto(`/auth/?token_hash=${mail?.tokenHash}&type=${mail?.kind}`);
  await page.getByRole('button', { name: 'Continue' }).click();
}

/** From the address itself, so that the profile is what comes next. */
export async function signIn(page: Page) {
  await page.goto('/sign-in/');
  await page.getByLabel('Email address').fill(EMAIL);
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByRole('main').getByRole('button', { exact: true, name: 'Sign in' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Your profile');
  await expect(page.getByText('All your results are in your account.')).toBeVisible();
}
