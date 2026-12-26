// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  canWorkOffline,
  parseSaveProgress,
  saveAllGames,
  type SaveProgress,
  startOfflineSupport,
} from './offline';

describe('parseSaveProgress', () => {
  it('reads what the worker says', () => {
    const progress = { savedCount: 3, status: 'saving', totalCount: 9 };
    expect(parseSaveProgress(progress)).toEqual(progress);
  });

  it.each([null, 'done', {}, { savedCount: 3, status: 'lost', totalCount: 9 }])(
    'ignores %j',
    (value) => {
      expect(parseSaveProgress(value)).toBeNull();
    }
  );
});

/** A worker that saves two files and tells about it. */
function installWorker({ isInstalled = false, isRefused = false } = {}) {
  const postMessage = vi.fn((_message: unknown, [port]: MessagePort[]) => {
    port?.postMessage('something else');
    port?.postMessage({ savedCount: 1, status: 'saving', totalCount: 2 });
    port?.postMessage({ savedCount: 2, status: 'done', totalCount: 2 });
  });

  const register = vi.fn(() =>
    isRefused ? Promise.reject(new Error('Not allowed')) : Promise.resolve({})
  );

  vi.stubGlobal('navigator', {
    serviceWorker: { ready: Promise.resolve({ active: { postMessage } }), register },
  });

  window.matchMedia = vi.fn().mockReturnValue({ matches: isInstalled });

  return { postMessage, register };
}

afterEach(() => vi.unstubAllGlobals());

describe('playing without internet', () => {
  it('tells how far it is while every game is saved', async () => {
    installWorker();
    const heard: SaveProgress[] = [];
    await saveAllGames((progress) => heard.push(progress));
    await vi.waitFor(() => expect(heard.map(({ status }) => status)).toEqual(['saving', 'done']));
  });

  it('starts the worker, and saves everything only for an installed site', async () => {
    const inBrowser = installWorker();
    await startOfflineSupport();
    expect(inBrowser.register).toHaveBeenCalledWith('/service-worker.js');
    expect(inBrowser.postMessage).not.toHaveBeenCalled();

    const installed = installWorker({ isInstalled: true });
    await startOfflineSupport();
    expect(installed.postMessage).toHaveBeenCalledTimes(1);
  });

  it('does without it when the browser cannot or will not', async () => {
    installWorker({ isRefused: true });
    await expect(startOfflineSupport()).resolves.toBeUndefined();
    vi.stubGlobal('navigator', {});
    expect(canWorkOffline()).toBe(false);
    await expect(startOfflineSupport()).resolves.toBeUndefined();
  });
});
