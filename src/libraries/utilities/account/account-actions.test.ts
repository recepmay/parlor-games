// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  type AccountServiceStub,
  createAccountService,
  fetchFrom,
} from '@/libraries/utilities/testing/account-service';

vi.mock('@/libraries/constants/account-service', async (load) => ({
  ...(await load<object>()),
  ACCOUNT_SERVICE: { address: 'https://accounts.example', publicKey: 'public' },
  hasAccounts: true,
}));

const RECORD = 'bentolino:record:nim';
const PASSWORD = 'four words in a row';
let service: AccountServiceStub;

/** The page is opened anew: what is on the device stays, and everything else begins again. */
async function openPage() {
  vi.resetModules();
  const actions = await import('./account-actions');
  const state = await import('./account-state');
  const keeper = await import('./results-keeper');
  state.startAccount();

  const until = (status: string) =>
    vi.waitFor(() => {
      const now = state.readAccountState();
      if (now.status !== status) throw new Error(`It is ${now.status}`);

      return now;
    });

  const account = async () => {
    const now = await until('signedIn');
    if (now.status !== 'signedIn') throw new Error('Not signed in');

    return now.account;
  };

  return { ...actions, ...keeper, ...state, account, until };
}

const addAda = () => {
  const person = service.addPerson({
    email: 'ada@example.com',
    isConfirmed: true,
    password: PASSWORD,
  });

  service.profiles.set(person.id, { name: 'Ada', photo_updated_at: null, picture: 'pic-crown' });

  return person;
};

beforeEach(() => {
  localStorage.clear();
  service = createAccountService();
  vi.stubGlobal('fetch', fetchFrom(service));
});

describe('an account', () => {
  it('is made with an email address, and only counts when that is confirmed', async () => {
    const page = await openPage();
    expect(page.readAccountState().status).toBe('signedOut');
    expect(await page.signUp('ada@example.com', PASSWORD, 'Ada')).toBeNull();
    expect(await page.signIn('ada@example.com', PASSWORD)).toBe('notConfirmed');
    expect(await page.sendConfirmation('ada@example.com')).toBeNull();
    const [mail] = service.mails;
    expect(await page.confirmLink(mail?.tokenHash ?? '', 'email')).toBeNull();
    expect(await page.account()).toMatchObject({
      email: 'ada@example.com',
      name: 'Ada',
      photo: null,
    });
    expect(service.profiles.size).toBe(1);
    // The name is used in rooms and games as well.
    expect(localStorage.getItem('bentolino:player-names')).toContain('Ada');
    expect(await page.confirmLink('used', 'email')).toBe('linkExpired');
  });

  it('that began with a link asks for a name and the age first', async () => {
    const page = await openPage();
    localStorage.setItem(RECORD, '{"win":1,"lose":0,"draw":0}');
    expect(await page.sendSignInLink('bo@example.com')).toBeNull();
    await page.confirmLink(service.mails[0]?.tokenHash ?? '', 'email');
    expect(await page.until('unfinished')).toMatchObject({ email: 'bo@example.com' });
    expect(service.saves.size).toBe(0);
    expect(await page.completeAccount({ name: 'Bo', picture: 'pic-sun' })).toBeNull();
    expect(await page.account()).toMatchObject({ name: 'Bo', picture: 'pic-sun' });
    await vi.waitFor(() => expect(service.saves.size).toBe(1));
  });

  it('is also opened with the code of an email', async () => {
    addAda();
    const page = await openPage();
    await page.sendSignInLink('ada@example.com');
    expect(await page.confirmCode('ada@example.com', '000000', 'email')).toBe('codeWrong');
    const code = service.mails[0]?.code ?? '';
    expect(await page.confirmCode('ada@example.com', code, 'email')).toBeNull();
    expect((await page.account()).name).toBe('Ada');
  });

  it('is closed on other devices by a new password', async () => {
    addAda();
    const page = await openPage();
    await page.signIn('ada@example.com', PASSWORD);
    const other = localStorage.getItem('bentolino-session') ?? '';
    await page.signOut('local');
    await page.signIn('ada@example.com', PASSWORD);
    await page.account();
    const mine = localStorage.getItem('bentolino-session') ?? '';
    expect(mine).not.toBe(other);
    expect(await page.changePassword('five words in a row')).toBeNull();
    expect((await page.account()).name).toBe('Ada');
    expect(await page.saveDetails({ name: 'Adele' })).toBeNull();
    expect(service.openSessions()).toBe(1);
  });

  it('refuses a wrong password', async () => {
    addAda();
    const page = await openPage();
    expect(await page.signIn('ada@example.com', 'wrong')).toBe('wrongPassword');
    expect(page.readAccountState().status).toBe('signedOut');
  });

  it('is still there at the next visit, and at once', async () => {
    addAda();
    const first = await openPage();
    await first.signIn('ada@example.com', PASSWORD);
    await first.account();
    const second = await openPage();
    expect(second.readAccountState()).toMatchObject({
      account: { name: 'Ada' },
      status: 'signedIn',
    });
  });

  it('is shown without a connection, and goes on when that is back', async () => {
    const { id } = addAda();
    const first = await openPage();
    await first.signIn('ada@example.com', PASSWORD);
    await first.account();
    expect(await first.saveResultsNow()).toBe(true);

    service.isDown = true;
    const second = await openPage();
    localStorage.setItem(RECORD, '{"win":2,"lose":0,"draw":0}');
    await vi.waitFor(() => expect(second.readSavingState()).toBe('waiting'), {
      // The library tries a few times before it gives up.
      timeout: 15_000,
    });
    expect(second.readAccountState().status).toBe('signedIn');
    expect(await second.saveDetails({ name: 'Adele' })).toBe('offline');

    service.isDown = false;
    window.dispatchEvent(new Event('online'));
    await vi.waitFor(() => expect(second.readSavingState()).toBe('saved'), { timeout: 15_000 });
    expect(JSON.stringify(service.saves.get(id))).toContain('win');
  });

  it('can be changed: name, photo, email address and password', async () => {
    const { id } = addAda();
    const page = await openPage();
    await page.signIn('ada@example.com', PASSWORD);
    await page.account();

    expect(await page.saveDetails({ name: 'Adele' })).toBeNull();
    expect(await page.savePhoto(new Blob(['picture'], { type: 'image/jpeg' }))).toBeNull();
    expect(service.profiles.get(id)).toMatchObject({ name: 'Adele', picture: null });
    expect((await page.account()).photo).toMatch(/^data:image\/jpeg/);
    expect(service.photos.size).toBe(1);

    // Another device downloads the photo.
    localStorage.removeItem(page.ACCOUNT_KEY);
    const other = await openPage();
    expect((await other.account()).photo).toMatch(/^data:image\/jpeg/);
    expect(await other.deletePhoto()).toBeNull();
    expect(service.photos.size).toBe(0);
    expect((await other.account()).photo).toBeNull();

    expect(await other.changePassword(PASSWORD)).toBe('passwordSame');
    expect(await other.changePassword('another long one')).toBeNull();
    expect(await other.changeEmail('adele@example.com')).toBeNull();
    const mail = service.mails.find(({ kind }) => kind === 'email_change');
    await other.confirmLink(mail?.tokenHash ?? '', 'email_change');
    await vi.waitFor(async () => expect((await other.account()).email).toBe('adele@example.com'));
  });

  it('leaves nothing of the person on the device after signing out', async () => {
    const { id } = addAda();
    localStorage.setItem(RECORD, '{"win":4,"lose":0,"draw":0}');
    localStorage.setItem('bentolino:theme', 'light');
    const page = await openPage();
    await page.signIn('ada@example.com', PASSWORD);
    await page.account();
    expect(await page.wouldLoseResults()).toBe(false);
    expect(await page.signOut('local')).toBeNull();
    expect(page.readAccountState().status).toBe('signedOut');
    expect(JSON.stringify(service.saves.get(id))).toContain('win');
    const left = JSON.stringify({ ...localStorage });
    expect(left).not.toMatch(/Ada|ada@|win|token|crown/);
    expect(left).toContain('light');
  });

  it('says so when results would be lost by signing out', async () => {
    addAda();
    const page = await openPage();
    await page.signIn('ada@example.com', PASSWORD);
    await page.account();
    await page.saveResultsNow();
    service.isDown = true;
    localStorage.setItem(RECORD, '{"win":4,"lose":0,"draw":0}');
    expect(await page.wouldLoseResults()).toBe(true);
    // Only the other devices need the service.
    expect(await page.signOut('global')).toBe('offline');
    expect(await page.signOut('local')).toBeNull();
    expect(localStorage.getItem('bentolino-session')).toBeNull();
  });

  it('is deleted with everything the service has, but not with the results on the device', async () => {
    addAda();
    localStorage.setItem(RECORD, '{"win":4,"lose":0,"draw":0}');
    const page = await openPage();
    await page.signIn('ada@example.com', PASSWORD);
    await page.account();
    await page.savePhoto(new Blob(['picture']));
    await page.saveResultsNow();
    expect(await page.deleteAccount()).toBeNull();
    expect([
      service.people.length,
      service.profiles.size,
      service.saves.size,
      service.photos.size,
    ]).toEqual([0, 0, 0, 0]);
    expect(page.readAccountState().status).toBe('signedOut');
    expect(localStorage.getItem(RECORD)).toContain('4');
    expect(localStorage.getItem('bentolino-sync')).toBeNull();
  });

  it('ends here when it was signed out everywhere else', async () => {
    addAda();
    const page = await openPage();
    await page.signIn('ada@example.com', PASSWORD);
    await page.account();
    await page.sendPasswordLink('ada@example.com');
    expect(service.mails).toMatchObject([{ kind: 'recovery', to: 'ada@example.com' }]);
    localStorage.removeItem('bentolino-session');
    const next = await openPage();
    expect(next.readAccountState().status).toBe('signedOut');
    expect(localStorage.getItem(next.ACCOUNT_KEY)).toBe('');
  });
});
