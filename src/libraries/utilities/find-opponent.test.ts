// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';

import type { RoomSession } from './room-session';

import { findOpponent } from './find-opponent';
import { broadcastRoomNetwork } from './room-network-broadcast';

const opened: RoomSession[] = [];
const search = (bucket: string, name: string) =>
  findOpponent({ bucket, name, network: broadcastRoomNetwork }).then((session) => {
    opened.push(session);
    return session;
  });

afterEach(() => {
  for (const session of opened.splice(0)) session.leave();
});

describe('findOpponent', () => {
  it('waits in a room when nobody else is looking', async () => {
    const first = await search('test-alone', 'Ada');

    expect(first.isHost).toBe(true);
    expect(first.room().seats).toHaveLength(1);
  });

  it('pairs two people who look for the same thing', async () => {
    const first = await search('test-pair', 'Ada');
    const second = await search('test-pair', 'Boris');
    await new Promise((resolve) => setTimeout(resolve, 100));

    expect(second.isHost).toBe(false);
    expect(first.room().seats.map((seat) => seat.name)).toEqual(['Ada', 'Boris']);
  });

  it('pairs two people who look a moment apart, while the first room is still opening', async () => {
    const firstSearch = search('test-race', 'Ada');
    await new Promise((resolve) => setTimeout(resolve, 20));
    const [first, second] = await Promise.all([firstSearch, search('test-race', 'Boris')]);
    await new Promise((resolve) => setTimeout(resolve, 100));

    expect([first.isHost, second.isHost].filter(Boolean)).toHaveLength(1);
    expect((first.isHost ? first : second).room().seats).toHaveLength(2);
  });

  it('pairs two people who look at the very same moment', async () => {
    const [first, second] = await Promise.all([
      search('test-same-moment', 'Ada'),
      search('test-same-moment', 'Boris'),
    ]);
    await new Promise((resolve) => setTimeout(resolve, 100));

    expect([first.isHost, second.isHost].filter(Boolean)).toHaveLength(1);
    expect((first.isHost ? first : second).room().seats).toHaveLength(2);
  });

  it('does not pair people who look for different things', async () => {
    const first = await search('test-a', 'Ada');
    const second = await search('test-b', 'Boris');

    expect(first.isHost && second.isHost).toBe(true);
  });
});
