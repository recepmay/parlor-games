import { describe, expect, it } from 'vitest';

import { ANY_GAME_BUCKET, bucketFor, QUEUE_SLOTS, queueCodeFor } from './matchmaking';
import { parseRoomCode } from './room-code';

describe('queueCodeFor', () => {
  it('makes valid room codes', () => {
    for (let slot = 0; slot < QUEUE_SLOTS; slot += 1) {
      expect(parseRoomCode(queueCodeFor('pac-man', slot))).not.toBeNull();
    }
  });

  it('gives the same code to everybody who looks for the same thing', () => {
    expect(queueCodeFor('pac-man', 2)).toBe(queueCodeFor('pac-man', 2));
  });

  it('gives each slot and each game its own code', () => {
    const codes = new Set<string>();
    for (const bucket of [ANY_GAME_BUCKET, 'pac-man', 'tic-tac-toe', 'four-in-a-row']) {
      for (let slot = 0; slot < QUEUE_SLOTS; slot += 1) codes.add(queueCodeFor(bucket, slot));
    }

    expect(codes.size).toBe(4 * QUEUE_SLOTS);
  });
});

describe('bucketFor', () => {
  it('waits for any game unless one was picked', () => {
    expect(bucketFor(null)).toBe(ANY_GAME_BUCKET);
    expect(bucketFor('pac-man')).toBe('pac-man');
  });
});
