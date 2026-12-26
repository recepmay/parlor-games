// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';

import { readStoredText } from '@/libraries/utilities/browser/stored-text';

import {
  createMatchId,
  forgetLinkMatch,
  hasMoveToSend,
  joinLinkMatch,
  keepLinkMatch,
  LINK_MATCHES_KEY,
  type LinkMatch,
  linkMatchPath,
  type OwnLinkMatch,
  parseLinkMatches,
  readLinkMatch,
} from './link-match';

const MATCH: LinkMatch = {
  id: 'abc12345',
  moves: [
    { payload: { from: 40, to: 33 }, seat: 1 },
    { payload: { from: 17, to: 24 }, seat: 2 },
  ],
  names: ['Ada', 'Bo & co'],
  slug: 'checkers',
};

const OWN: OwnLinkMatch = { ...MATCH, hasTurn: false, isOver: false, seat: 1 };
const searchOf = (path: string) => path.slice(path.indexOf('?'));
const readKept = () => parseLinkMatches(readStoredText(LINK_MATCHES_KEY));

describe('a match in a link', () => {
  beforeEach(() => window.localStorage.clear());

  it('comes out of the link as it went in', () => {
    expect(readLinkMatch(searchOf(linkMatchPath(MATCH, 2)))).toEqual({ match: MATCH, seat: 2 });
  });

  it('can hold a point outside the pitch', () => {
    const goal: LinkMatch = {
      ...MATCH,
      moves: [{ payload: { column: 4, row: -1 }, seat: 1 }],
      slug: 'paper-soccer',
    };

    expect(readLinkMatch(searchOf(linkMatchPath(goal, 1)))?.match.moves).toEqual(goal.moves);
  });

  it.each([
    ['no game', '?id=abc12345'],
    ['a game with secrets', '?game=sea-battle&id=abc12345'],
    ['no id', '?game=checkers'],
    ['a move with a number missing', '?game=checkers&id=abc12345&moves=1.40'],
    ['anything else as a move', '?game=nim&id=abc12345&moves=1.x.2'],
    ['a seat that does not exist', '?game=reversi&id=abc12345&moves=3.12'],
  ])('refuses %s', (_, search) => {
    expect(readLinkMatch(search)).toBeNull();
  });

  it('makes names safe to show', () => {
    const read = readLinkMatch(
      '?game=nim&id=abc12345&name1=%E2%80%AEAda%00&name2=' + 'x'.repeat(99)
    );

    expect(read?.match.names).toEqual(['Ada', 'x'.repeat(16)]);
  });

  it('makes ids that are taken back', () => {
    expect(readLinkMatch(`?game=nim&id=${createMatchId()}`)).not.toBeNull();
  });

  it('keeps matches, newest first and each one once', () => {
    keepLinkMatch(OWN);
    keepLinkMatch({ ...OWN, id: 'other123' });
    keepLinkMatch({ ...OWN, isOver: true });
    expect(readKept().map(({ id, isOver }) => [id, isOver])).toEqual([
      ['abc12345', true],
      ['other123', false],
    ]);
    expect(readKept()[0]).toEqual({ ...OWN, isOver: true });
    forgetLinkMatch('abc12345');
    expect(readKept()).toHaveLength(1);
  });

  it('keeps the side of this device, and moves that are newer than the link', () => {
    const oldLink = { match: { ...MATCH, moves: MATCH.moves.slice(0, 1) }, seat: 2 as const };
    expect(joinLinkMatch(oldLink, [OWN])).toEqual(OWN);
    expect(joinLinkMatch(oldLink, [])).toMatchObject({ moves: oldLink.match.moves, seat: 2 });

    const newLink = { match: MATCH, seat: 1 as const };
    const earlier = { ...OWN, moves: MATCH.moves.slice(0, 1) };
    expect(joinLinkMatch(newLink, [earlier]).moves).toHaveLength(2);
  });

  it('knows whether there is a move to send', () => {
    expect(hasMoveToSend(OWN)).toBe(false);
    expect(hasMoveToSend({ ...OWN, seat: 2 })).toBe(true);
    expect(hasMoveToSend({ ...OWN, moves: [] })).toBe(false);
  });
});
