import { describe, expect, it } from 'vitest';

import { championOf, createTournament, nextMatch, parseTournament, winMatch } from './tournament';

const NAMES = ['Ada', 'Bo', 'Cy', 'Di', 'Ed', 'Flo', 'Gus', 'Hal'];

describe('a tournament', () => {
  it.each([3, 4, 5, 6, 7, 8])(
    'of %i people ends with one champion, after everybody else lost once',
    (count) => {
      const names = NAMES.slice(0, count);
      let tournament = createTournament('nim', names);
      const losers: string[] = [];

      for (let place = nextMatch(tournament); place; place = nextMatch(tournament)) {
        const { first, second } = tournament.rounds[place.round]?.[place.match] ?? {};
        losers.push(second as string);
        tournament = winMatch(tournament, place, first as string);
      }

      expect(losers).toHaveLength(count - 1);
      expect(new Set([...losers, championOf(tournament)])).toEqual(new Set(names));
    }
  );

  it('comes back from storage, and nothing else does', () => {
    const tournament = createTournament('checkers', NAMES.slice(0, 5));
    expect(parseTournament(JSON.stringify(tournament))).toEqual(tournament);
    expect(parseTournament('')).toBeNull();
    expect(parseTournament('{"slug":"checkers","rounds":[]}')).toBeNull();
    expect(parseTournament('{"slug":"sudoku","rounds":[[],[]]}')).toBeNull();
    expect(parseTournament('{"slug":"nim","rounds":[[1,2],[3]]}')).toBeNull();
  });
});
