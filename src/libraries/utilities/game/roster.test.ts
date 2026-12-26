import { describe, expect, it } from 'vitest';

import {
  clampPartySize,
  createRoster,
  MAX_PARTY_PLAYERS,
  MIN_PARTY_PLAYERS,
  nextSeat,
} from './roster';

const nameFor = (position: number) => (position < 0 ? 'CPU' : `Player ${position + 1}`);

describe('createRoster', () => {
  it('seats one person for solo and a person plus the CPU for cpu', () => {
    expect(createRoster({ mode: 'solo', nameFor }).map((seat) => seat.kind)).toEqual(['human']);
    expect(createRoster({ mode: 'cpu', nameFor }).map((seat) => [seat.kind, seat.name])).toEqual([
      ['human', 'Player 1'],
      ['cpu', 'CPU'],
    ]);
  });

  it('seats two people for local and the chosen number for a party', () => {
    expect(createRoster({ humanCount: 5, mode: 'local', nameFor })).toHaveLength(2);
    expect(createRoster({ humanCount: 5, mode: 'party', nameFor })).toHaveLength(5);
  });

  it('keeps a party between three and the maximum', () => {
    expect(clampPartySize(1)).toBe(MIN_PARTY_PLAYERS);
    expect(clampPartySize(99)).toBe(MAX_PARTY_PLAYERS);
    expect(clampPartySize(99, 4)).toBe(4);
    expect(createRoster({ humanCount: 99, mode: 'party', nameFor })).toHaveLength(
      MAX_PARTY_PLAYERS
    );
  });

  it('uses typed names, falls back for blank ones and gives every seat its own id and colour', () => {
    const roster = createRoster({ mode: 'party', nameFor, names: ['Ada', '  ', 'Cem'] });

    expect(roster.map((seat) => seat.name)).toEqual(['Ada', 'Player 2', 'Cem']);
    expect(new Set(roster.map((seat) => seat.id)).size).toBe(3);
    expect(new Set(roster.map((seat) => seat.tone)).size).toBe(3);
  });

  it('goes round the table and wraps', () => {
    const roster = createRoster({ mode: 'local', nameFor });

    expect(nextSeat(roster, 'seat-1').id).toBe('seat-2');
    expect(nextSeat(roster, 'seat-2').id).toBe('seat-1');
  });
});
