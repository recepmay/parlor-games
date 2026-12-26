// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { Entries } from './merge-play-data';

import {
  hasUnsavedEntries,
  readDeviceEntries,
  removeDeviceEntries,
  type SavedEntries,
  type SaveStore,
  syncPlayData,
} from './play-data-sync';

const RECORD = 'bentolino:record:nim';
const wins = (win: number) => JSON.stringify({ draw: 0, lose: 0, win });
const winsHere = () => (JSON.parse(localStorage.getItem(RECORD) ?? '{}') as { win?: number }).win;

function createStore(start: null | SavedEntries = null) {
  let saved = start;

  const store: SaveStore = {
    read: vi.fn(() => Promise.resolve(saved)),
    write: vi.fn((entries: Entries, revision: null | number) => {
      if ((saved?.revision ?? null) !== revision) return Promise.resolve(false);
      saved = { entries, revision: (revision ?? 0) + 1 };

      return Promise.resolve(true);
    }),
  };

  return { ...store, saved: () => saved };
}

/** Another browser with the same account. */
async function onOtherDevice(work: () => Promise<void> | void) {
  const here = { ...localStorage };
  localStorage.clear();
  await work();
  localStorage.clear();
  for (const [key, text] of Object.entries(here)) localStorage.setItem(key, String(text));
}

beforeEach(() => localStorage.clear());

describe('syncPlayData', () => {
  it('fills a new account with what is on the device, but not with choices of the device', async () => {
    localStorage.setItem(RECORD, wins(3));
    localStorage.setItem('bentolino:theme', 'light');
    const store = createStore();
    expect(hasUnsavedEntries()).toBe(true);
    await syncPlayData('ada', store);
    expect(store.saved()).toEqual({ entries: { [RECORD]: wins(3) }, revision: 1 });
    expect(hasUnsavedEntries()).toBe(false);
  });

  it('adds up what two devices do, also when they take turns', async () => {
    localStorage.setItem(RECORD, wins(3));
    const store = createStore();
    await syncPlayData('ada', store);

    await onOtherDevice(async () => {
      await syncPlayData('ada', store);
      expect(winsHere()).toBe(3);
      localStorage.setItem(RECORD, wins(5));
      await syncPlayData('ada', store);
    });

    localStorage.setItem(RECORD, wins(4));
    await syncPlayData('ada', store);
    expect(winsHere()).toBe(6);
    await syncPlayData('ada', store);
    expect(winsHere()).toBe(6);
    expect(JSON.parse(store.saved()?.entries[RECORD] ?? '')).toMatchObject({ win: 6 });
  });

  it('starts again when another device was faster', async () => {
    const store = createStore({ entries: { [RECORD]: wins(1) }, revision: 4 });
    await syncPlayData('ada', store);
    localStorage.setItem(RECORD, wins(2));
    const { write } = store;

    const racing: SaveStore = {
      ...store,
      write: vi.fn(write).mockImplementationOnce(async () => {
        await write({ [RECORD]: wins(11) }, 4);

        return false;
      }),
    };

    await syncPlayData('ada', racing);
    expect(winsHere()).toBe(12);
    expect(store.saved()?.revision).toBe(6);
  });

  it('loses and doubles nothing when the connection breaks halfway', async () => {
    const store = createStore({ entries: { [RECORD]: wins(10) }, revision: 1 });
    await syncPlayData('ada', store);
    localStorage.setItem(RECORD, wins(12));
    await store.write({ [RECORD]: wins(11) }, 1);
    const broken = { ...store, write: () => Promise.reject(new TypeError('Failed to fetch')) };
    await expect(syncPlayData('ada', broken)).rejects.toThrow();
    expect(winsHere()).toBe(13);
    expect(hasUnsavedEntries()).toBe(true);
    await syncPlayData('ada', store);
    expect(winsHere()).toBe(13);
    expect(JSON.parse(store.saved()?.entries[RECORD] ?? '')).toMatchObject({ win: 13 });
  });

  it('deletes in the account what was deleted on the device', async () => {
    const store = createStore({ entries: { [RECORD]: wins(1) }, revision: 1 });
    await syncPlayData('ada', store);
    localStorage.removeItem(RECORD);
    await syncPlayData('ada', store);
    expect(store.saved()?.entries).toEqual({});
  });

  it('never mixes the results of two people', async () => {
    localStorage.setItem(RECORD, wins(50));
    await syncPlayData('ada', createStore());
    const store = createStore({ entries: { [RECORD]: wins(1) }, revision: 1 });
    await syncPlayData('bo', store);
    expect(winsHere()).toBe(1);
  });

  it('gives up when it is never its turn', async () => {
    const store = createStore({ entries: {}, revision: 1 });
    localStorage.setItem(RECORD, wins(1));
    const busy = { ...store, write: vi.fn(() => Promise.resolve(false)) };
    await expect(syncPlayData('ada', busy)).rejects.toThrow('another device');
    expect(busy.write).toHaveBeenCalledTimes(5);
  });

  it('puts everything back when the disk is full', async () => {
    localStorage.setItem(RECORD, wins(2));

    const store = createStore({
      entries: { 'bentolino:stars': '{"nim":1}', [RECORD]: wins(7) },
      revision: 1,
    });

    const write = Storage.prototype.setItem;

    const full = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (
      this: Storage,
      key,
      text
    ) {
      if (key === 'bentolino:stars') throw new Error('full');
      write.call(this, key, text);
    });

    await expect(syncPlayData('ada', store)).rejects.toThrow('full');
    full.mockRestore();
    expect(readDeviceEntries()).toEqual({ [RECORD]: wins(2) });
  });
});

describe('removeDeviceEntries', () => {
  it('leaves the choices of the device', () => {
    localStorage.setItem(RECORD, wins(2));
    localStorage.setItem('bentolino:theme', 'light');
    removeDeviceEntries();
    expect({ ...localStorage }).toEqual({ 'bentolino:theme': 'light' });
  });
});
