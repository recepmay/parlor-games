// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';

import {
  buildInviteLink,
  forgetInviteCode,
  onlineRoomHref,
  readInviteCode,
  readRequestedGame,
} from './room-link';

const LOCATION = {
  origin: 'https://example.github.io',
  pathname: '/bentolino/room/',
  search: '',
};

describe('buildInviteLink', () => {
  it('points at the room page, with the code', () => {
    expect(buildInviteLink(LOCATION, 'K7MQ2X')).toBe(
      'https://example.github.io/bentolino/room/?code=K7MQ2X'
    );
  });

  it('keeps a same-browser room on the same-browser network', () => {
    expect(buildInviteLink({ ...LOCATION, search: '?network=local' }, 'K7MQ2X')).toContain(
      'code=K7MQ2X&network=local'
    );
  });

  it('does not copy other parts of the address into the link', () => {
    expect(
      buildInviteLink({ ...LOCATION, search: '?code=OLDOLD&secret=1' }, 'K7MQ2X')
    ).not.toContain('secret');
  });
});

describe('readInviteCode', () => {
  it('reads a code, however it was typed', () => {
    expect(readInviteCode('?code=k7mq2x')).toBe('K7MQ2X');
  });

  it('ignores a missing or invalid code', () => {
    expect(readInviteCode('')).toBeNull();
    expect(readInviteCode('?code=nope')).toBeNull();
  });
});

describe('readRequestedGame', () => {
  it('reads the game from the address', () => {
    expect(readRequestedGame('?game=crumb-chase')).toBe('crumb-chase');
    expect(readRequestedGame('')).toBeNull();
  });
});

describe('onlineRoomHref', () => {
  it('opens the room page, for a game when one is given', () => {
    expect(onlineRoomHref()).toBe('/room/');
    expect(onlineRoomHref('tic-tac-toe')).toBe('/room/?game=tic-tac-toe');
  });
});

describe('forgetInviteCode', () => {
  it('removes the code from the address and keeps the rest', () => {
    window.history.replaceState(null, '', '/room/?code=K7MQ2X&network=local');

    forgetInviteCode();

    expect(window.location.search).toBe('?network=local');
  });

  it('does nothing when there is no code', () => {
    window.history.replaceState(null, '', '/room/?game=crumb-chase');

    forgetInviteCode();

    expect(window.location.search).toBe('?game=crumb-chase');
  });
});
