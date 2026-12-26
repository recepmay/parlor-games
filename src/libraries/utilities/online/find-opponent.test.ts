// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';

import type { RoomSession } from './room-session';

import { findOpponent } from './find-opponent';
import { joinRoom } from './join-room';
import { queueCodeFor } from './matchmaking';
import { broadcastRoomNetwork } from './room-network-broadcast';

const opened: RoomSession[] = [];
const ANY_GAME = null;

const search = (wantedGame: null | string, name: string) =>
  findOpponent({ name, network: broadcastRoomNetwork, wantedGame }).then((session) => {
    opened.push(session);

    return session;
  });

const settle = () => new Promise((resolve) => setTimeout(resolve, 100));

const namesIn = (session: RoomSession) => session.room().seats.map((seat) => seat.name);

afterEach(async () => {
  for (const session of opened.splice(0)) session.leave();
  await settle();
});

describe('findOpponent', () => {
  it('waits in the first place when nobody else is looking', async () => {
    const ada = await search('crumb-chase', 'Ada');

    expect(ada.isHost).toBe(true);
    expect(ada.room().code).toBe(queueCodeFor(0));
    expect(namesIn(ada)).toEqual(['Ada']);
  });

  it('pairs two people who want the same game', async () => {
    const ada = await search('crumb-chase', 'Ada');
    const boris = await search('crumb-chase', 'Boris');
    await settle();

    expect(boris.isHost).toBe(false);
    expect(namesIn(ada)).toEqual(['Ada', 'Boris']);
    expect(boris.room().gameSlug).toBe('crumb-chase');
  });

  it('marks the room of two people who do not know each other, under its own code too', async () => {
    const ada = await search('crumb-chase', 'Ada');
    const boris = await search('crumb-chase', 'Boris');
    await settle();

    expect(ada.room().code).not.toBe(queueCodeFor(0));
    expect(ada.room().isBetweenStrangers).toBe(true);
    expect(boris.room().isBetweenStrangers).toBe(true);
  });

  it('pairs somebody who wants any game with somebody waiting for one', async () => {
    const ada = await search('tic-tac-toe', 'Ada');
    const boris = await search(ANY_GAME, 'Boris');
    await settle();

    expect(namesIn(ada)).toEqual(['Ada', 'Boris']);
    expect(boris.room().gameSlug).toBe('tic-tac-toe');
  });

  it('plays the newcomer’s game when the person waiting wants any game', async () => {
    const ada = await search(ANY_GAME, 'Ada');
    const boris = await search('tic-tac-toe', 'Boris');
    await settle();

    expect(namesIn(ada)).toEqual(['Ada', 'Boris']);
    expect(ada.room().gameSlug).toBe('tic-tac-toe');
    expect(boris.room().maxSeats).toBe(2);
  });

  it('agrees on some game when both want any', async () => {
    const ada = await search(ANY_GAME, 'Ada');
    const boris = await search(ANY_GAME, 'Boris');
    await settle();

    expect(ada.room().gameSlug).toBeTruthy();
    expect(boris.room().gameSlug).toBe(ada.room().gameSlug);
  });

  it('lets people who want different games wait side by side', async () => {
    const ada = await search('crumb-chase', 'Ada');
    const boris = await search('tic-tac-toe', 'Boris');

    expect([ada.isHost, boris.isHost]).toEqual([true, true]);
    expect(boris.room().code).toBe(queueCodeFor(1));
  });

  it('finds somebody who waits beyond a place that is free again', async () => {
    const ada = await search('crumb-chase', 'Ada');
    const boris = await search('tic-tac-toe', 'Boris');
    ada.leave();
    await settle();

    await search('tic-tac-toe', 'Cem');
    await settle();

    expect(namesIn(boris)).toEqual(['Boris', 'Cem']);
  });

  it('gives its place to the next pair once a match is made', async () => {
    const ada = await search('crumb-chase', 'Ada');
    await search('crumb-chase', 'Boris');

    const cem = await search('crumb-chase', 'Cem');

    expect(namesIn(ada)).toEqual(['Ada', 'Boris']);
    expect(cem.isHost).toBe(true);
    expect(cem.room().code).toBe(queueCodeFor(0));
  });

  it('pairs two people who look at the very same moment', async () => {
    const [ada, boris] = await Promise.all([
      search(ANY_GAME, 'Ada'),
      search('crumb-chase', 'Boris'),
    ]);

    await settle();

    expect([ada.isHost, boris.isHost].filter(Boolean)).toHaveLength(1);
    expect(namesIn(ada.isHost ? ada : boris)).toHaveLength(2);
  });

  it('pairs two people who look a moment apart, while the first room is still opening', async () => {
    const firstSearch = search('crumb-chase', 'Ada');
    await new Promise((resolve) => setTimeout(resolve, 20));
    const [ada, boris] = await Promise.all([firstSearch, search('crumb-chase', 'Boris')]);
    await settle();

    expect([ada.isHost, boris.isHost].filter(Boolean)).toHaveLength(1);
    expect(namesIn(ada.isHost ? ada : boris)).toHaveLength(2);
  });
});

describe('after two people were paired', () => {
  it('gives the pair a code of their own, so that either can come back', async () => {
    const ada = await search('crumb-chase', 'Ada');
    const boris = await search('crumb-chase', 'Boris');
    await settle();
    ada.start();
    await settle();

    const code = ada.room().code;
    expect(code).not.toBe(queueCodeFor(0));
    expect(boris.room().code).toBe(code);

    const back = await joinRoom({
      code,
      name: 'Boris',
      network: broadcastRoomNetwork,
      token: boris.token,
    });

    opened.push(back);
    expect(back.localSeatId).toBe('seat-2');
  });
});
