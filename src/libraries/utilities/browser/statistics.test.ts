// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  areStatisticsOn,
  countFinishedGame,
  countPage,
  STATISTICS_KEY,
  switchStatistics,
} from './statistics';

vi.mock('@/libraries/constants/statistics', () => ({ STATISTICS_CODE: 'bentolino-test' }));

const fetchStub = vi.fn(() => Promise.resolve(new Response()));
const sentAddress = () => new URL(String((fetchStub.mock.calls[0] as unknown[])[0]));

describe('statistics', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', fetchStub);
    vi.stubGlobal('location', { host: 'play.example', hostname: 'play.example' });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    fetchStub.mockClear();
    localStorage.clear();
  });

  it('sends the page and the site somebody came from, but not the page they came from', () => {
    countPage('/games/nim/', 'https://search.example/find?words=secret');

    const address = sentAddress();
    expect(address.origin).toBe('https://bentolino-test.goatcounter.com');
    expect(address.searchParams.get('p')).toBe('/games/nim/');
    expect(address.searchParams.get('r')).toBe('https://search.example');
    expect(address.href).not.toContain('secret');
  });

  it('sends no cookies and does not tell which address it is sent from', () => {
    countPage('/');

    expect(fetchStub).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ credentials: 'omit', referrerPolicy: 'no-referrer' })
    );
  });

  it('leaves out a page of the site itself as the place somebody came from', () => {
    countPage('/', 'https://play.example/games/nim/');

    expect(sentAddress().searchParams.has('r')).toBe(false);
  });

  it('counts a finished game as an event', () => {
    countFinishedGame('nim');

    expect(sentAddress().searchParams.get('p')).toBe('finished/nim');
    expect(sentAddress().searchParams.get('e')).toBe('true');
  });

  it('sends nothing once it is switched off, and again when it is switched on', () => {
    switchStatistics(false);
    countPage('/');
    expect(fetchStub).not.toHaveBeenCalled();

    switchStatistics(true);
    countPage('/');
    expect(fetchStub).toHaveBeenCalledOnce();
    expect(localStorage.getItem(STATISTICS_KEY)).toBe('');
  });

  it.each([{ doNotTrack: '1' }, { globalPrivacyControl: true }])(
    'takes %o of the browser as a no',
    (wish) => {
      vi.stubGlobal('navigator', wish);
      countPage('/');

      expect(areStatisticsOn()).toBe(false);
      expect(fetchStub).not.toHaveBeenCalled();
    }
  );

  it('does not count visits to a copy on your own computer', () => {
    vi.stubGlobal('location', { host: 'localhost:3000', hostname: 'localhost' });
    countPage('/');

    expect(fetchStub).not.toHaveBeenCalled();
  });
});
