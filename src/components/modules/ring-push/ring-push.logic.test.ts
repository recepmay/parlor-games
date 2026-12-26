import { describe, expect, it } from 'vitest';

import {
  ARENA_CENTRE,
  ARENA_RADIUS,
  type Discs,
  isOffRing,
  isSettled,
  launch,
  MAX_PULL,
  speedOf,
  startingDiscs,
  stepDiscs,
} from './ring-push.logic';

function run(discs: Discs, milliseconds: number): Discs {
  let current = discs;
  for (let elapsed = 0; elapsed < milliseconds; elapsed += 16) current = stepDiscs(current, 16);

  return current;
}

describe('ring push', () => {
  it('starts with both discs inside the ring and at rest', () => {
    const discs = startingDiscs();

    expect(isOffRing(discs.you)).toBe(false);
    expect(isOffRing(discs.cpu)).toBe(false);
    expect(isSettled(discs)).toBe(true);
  });

  it('launches away from the direction of the pull, harder for a longer pull', () => {
    const disc = startingDiscs().you;
    const short = launch(disc, -5, 0);
    const long = launch(disc, -MAX_PULL, 0);

    expect(short.velocityX).toBeGreaterThan(0);
    expect(long.velocityX).toBeGreaterThan(short.velocityX);
    expect(launch(disc, -MAX_PULL * 4, 0).velocityX).toBeCloseTo(long.velocityX);
  });

  it('slows down and comes to rest', () => {
    const shot = { ...startingDiscs(), you: launch(startingDiscs().you, 0, -10) };
    const later = run(shot, 6000);

    expect(isSettled(later)).toBe(true);
  });

  it('passes the push on when the discs collide', () => {
    const start = startingDiscs();
    const hit = run({ cpu: start.cpu, you: launch(start.you, -MAX_PULL, 0) }, 400);

    expect(speedOf(hit.cpu)).toBeGreaterThan(0);
    expect(hit.cpu.x).toBeGreaterThan(start.cpu.x);
  });

  it('pushes a disc off the ring with a hard shot', () => {
    const discs: Discs = {
      cpu: { velocityX: 0, velocityY: 0, x: ARENA_CENTRE + ARENA_RADIUS - 8, y: ARENA_CENTRE },
      you: launch(
        { velocityX: 0, velocityY: 0, x: ARENA_CENTRE + 8, y: ARENA_CENTRE },
        -MAX_PULL,
        0
      ),
    };

    const result = run(discs, 1500);

    expect(isOffRing(result.cpu)).toBe(true);
  });
});
