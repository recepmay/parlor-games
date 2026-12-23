// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';

import { deletePlayData, exportPlayData, importPlayData, readPlayedGames } from './play-data';

beforeEach(() => localStorage.clear());

const addRecord = (slug: string, record: object) =>
  localStorage.setItem(`parlor:record:${slug}`, JSON.stringify(record));

describe('what was played on this device', () => {
  it('lists the games with a record, most played first', () => {
    addRecord('nim', { draw: 0, lose: 1, win: 1 });
    addRecord('reversi', { draw: 1, lose: 2, win: 3 });
    addRecord('sudoku', { draw: 0, lose: 0, win: 0 });

    expect(readPlayedGames().map((entry) => [entry.game.slug, entry.played])).toEqual([
      ['reversi', 6],
      ['nim', 2],
    ]);
  });

  it('can be saved and loaded on another device', () => {
    addRecord('nim', { draw: 0, lose: 1, win: 1 });
    localStorage.setItem('parlor:best:pac-man:hard', '900');
    localStorage.setItem('another-site', 'secret');
    const copy = exportPlayData(new Date('2026-12-23T12:00:00Z'));
    expect(copy).not.toContain('secret');
    localStorage.clear();

    expect(importPlayData(copy)).toEqual({ entryCount: 2, ok: true });
    expect(localStorage.getItem('parlor:best:pac-man:hard')).toBe('900');
    expect(localStorage.getItem('another-site')).toBeNull();
  });

  it('refuses a file that is not a copy of play data, and changes nothing', () => {
    addRecord('nim', { draw: 0, lose: 0, win: 5 });
    for (const text of ['hello', '{}', '{"app":"other","entries":{"parlor:x":"1"},"version":1}']) {
      expect(importPlayData(text)).toEqual({ ok: false });
    }
    expect(readPlayedGames()).toHaveLength(1);
  });

  it('never writes keys of anything else', () => {
    const text = JSON.stringify({
      app: 'parlor',
      entries: { 'evil-key': '1', 'parlor:best:nim': '3', 'parlor:odd': 7 },
      version: 1,
    });

    expect(importPlayData(text)).toEqual({ entryCount: 1, ok: true });
    expect(localStorage.getItem('evil-key')).toBeNull();
  });

  it('can be deleted, without touching other data', () => {
    addRecord('nim', { draw: 0, lose: 0, win: 5 });
    localStorage.setItem('another-site', 'stays');

    deletePlayData();

    expect(readPlayedGames()).toEqual([]);
    expect(localStorage.getItem('another-site')).toBe('stays');
  });
});
