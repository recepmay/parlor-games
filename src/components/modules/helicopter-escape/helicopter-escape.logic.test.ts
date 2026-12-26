import { describe, expect, it } from 'vitest';

import {
  advance,
  BAR_WIDTH,
  distanceOf,
  FIELD_HEIGHT,
  FIELD_WIDTH,
  gapAt,
  HELICOPTER_X,
  hitsAnything,
  newPlay,
  type Play,
  RULES,
  SEGMENT_WIDTH,
  segmentAt,
  setHolding,
  speedOf,
} from './helicopter-escape.logic';

const rules = RULES.medium;
const middle = () => 0.5;

/** A play in a wide, flat cave without bars, so that only the helicopter's own movement matters. */
const emptyCave = (overrides: Partial<Play> = {}): Play => {
  const play = newPlay(rules, middle);

  return { ...play, bars: [], ...overrides };
};

describe('a new play', () => {
  it('starts in the middle with a cave reaching past the right edge', () => {
    const play = newPlay(rules, middle);

    expect(play.helicopterY).toBe(FIELD_HEIGHT / 2);
    expect(play.nextSegmentIndex * SEGMENT_WIDTH).toBeGreaterThan(FIELD_WIDTH);
    expect(play.bars).toEqual([]);
    expect(hitsAnything(play)).toBe(false);
  });

  it('keeps every segment of the cave open and inside the field', () => {
    let play = newPlay(rules, Math.random);

    for (let frame = 0; frame < 600; frame++) {
      play = {
        ...advance({ ...play, helicopterY: 150, status: 'playing' }, 0.016, rules, Math.random)
          .play,
      };
    }

    expect(
      play.segments.every(
        (segment) =>
          segment.ceiling >= 0 &&
          segment.floor <= FIELD_HEIGHT &&
          segment.floor - segment.ceiling >= rules.minimumGap - 0.001
      )
    ).toBe(true);
  });

  it('narrows the gap as the cave goes on, down to a limit', () => {
    expect(gapAt(500, rules)).toBeLessThan(gapAt(0, rules));
    expect(gapAt(1_000_000, rules)).toBe(rules.minimumGap);
  });
});

describe('flying', () => {
  it('falls when released and rises when held', () => {
    const start = emptyCave();

    const falling = advance(start, 0.3, rules, middle).play;
    const rising = advance(setHolding(start, true), 0.3, rules, middle).play;

    expect(falling.helicopterY).toBeGreaterThan(start.helicopterY);
    expect(rising.helicopterY).toBeLessThan(start.helicopterY);
  });

  it('turns around smoothly rather than at once', () => {
    let play = emptyCave();
    play = advance(play, 0.2, rules, middle).play;
    const fallingSpeed = play.verticalSpeed;
    play = advance(setHolding(play, true), 0.02, rules, middle).play;

    expect(fallingSpeed).toBeGreaterThan(0);
    expect(play.verticalSpeed).toBeLessThan(fallingSpeed);
    expect(play.verticalSpeed).toBeGreaterThan(-100);
  });

  it('never moves faster than the speed limit', () => {
    const play = advance(
      setHolding(emptyCave({ helicopterY: 150 }), true),
      0.05,
      rules,
      middle
    ).play;

    const long = { ...play, helicopterY: 150, verticalSpeed: 0 };

    expect(Math.abs(advance(long, 0.1, rules, middle).play.verticalSpeed)).toBeLessThanOrEqual(230);
  });

  it('keeps holding unchanged when the state is already right', () => {
    const play = emptyCave();

    expect(setHolding(play, false)).toBe(play);
    expect(setHolding(play, true).holding).toBe(true);
  });
});

describe('distance and speed', () => {
  it('counts metres from the scroll and speeds up with them', () => {
    const start = emptyCave();
    const later = { ...start, scroll: 3000 };

    expect(distanceOf(later)).toBe(300);
    expect(speedOf(later, rules)).toBeGreaterThan(speedOf(start, rules));
    expect(speedOf({ ...start, scroll: 1_000_000 }, rules)).toBe(rules.startSpeed + 100);
  });

  it('scrolls by the speed over the time', () => {
    const start = emptyCave();

    const moved = advance(setHolding(start, false), 0.05, rules, middle).play;

    expect(moved.scroll).toBeCloseTo(speedOf(start, rules) * 0.05, 1);
  });

  it('gives the same result in small and large frames', () => {
    const start = emptyCave();

    const once = advance(start, 0.1, rules, middle).play;
    let split = start;
    for (let frame = 0; frame < 10; frame++) split = advance(split, 0.01, rules, middle).play;

    expect(split.scroll).toBeCloseTo(once.scroll, 1);
    expect(Math.abs(split.helicopterY - once.helicopterY)).toBeLessThan(1);
  });
});

describe('collisions', () => {
  it('crashes into the floor when it falls', () => {
    let play = emptyCave();
    let crashed = false;

    for (let frame = 0; frame < 120 && !crashed; frame++) {
      const result = advance(play, 0.016, rules, middle);
      play = result.play;
      crashed = result.events.includes('crashed');
    }

    expect(crashed).toBe(true);
    expect(play.status).toBe('lost');
  });

  it('crashes into the ceiling when it is held', () => {
    let play = setHolding(emptyCave(), true);
    let crashed = false;

    for (let frame = 0; frame < 120 && !crashed; frame++) {
      const result = advance(play, 0.016, rules, middle);
      play = result.play;
      crashed = result.events.includes('crashed');
    }

    expect(crashed).toBe(true);
  });

  it('crashes into a bar and not past it', () => {
    const play = emptyCave({ helicopterY: 150 });
    const barAhead = { height: 60, x: play.scroll + HELICOPTER_X + 4, y: 120 };
    const barAbove = { height: 40, x: play.scroll + HELICOPTER_X + 4, y: 60 };

    expect(hitsAnything({ ...play, bars: [barAhead] })).toBe(true);
    expect(hitsAnything({ ...play, bars: [barAbove] })).toBe(false);
    expect(BAR_WIDTH).toBeGreaterThan(0);
  });

  it('stops moving once the run is over', () => {
    const over = { ...emptyCave(), status: 'lost' as const };

    expect(advance(over, 1, rules, middle).play).toBe(over);
    expect(setHolding(over, true)).toBe(over);
  });
});

describe('the cave', () => {
  it('adds bars after the flat start', () => {
    let play = emptyCave();

    for (let frame = 0; frame < 30; frame++) {
      play = advance({ ...play, helicopterY: 150, status: 'playing' }, 0.1, rules, middle).play;
    }

    expect(play.bars.length).toBeGreaterThan(0);
    expect(play.bars.every((bar) => bar.y >= 0 && bar.y + bar.height <= FIELD_HEIGHT)).toBe(true);
  });

  it('forgets cave and bars that are far behind', () => {
    let play = emptyCave();

    for (let frame = 0; frame < 40; frame++) {
      play = advance({ ...play, helicopterY: 150, status: 'playing' }, 0.1, rules, middle).play;
    }

    expect(play.firstSegmentIndex).toBeGreaterThan(0);
    expect(segmentAt(play, 0)).toBeUndefined();
    expect(segmentAt(play, play.firstSegmentIndex)).toBeDefined();
    expect(play.segments.length).toBeLessThan(80);
  });

  it('is harder on higher levels', () => {
    expect(RULES.hard.goal).toBeGreaterThan(RULES.easy.goal);
    expect(RULES.hard.startSpeed).toBeGreaterThan(RULES.easy.startSpeed);
    expect(RULES.hard.minimumGap).toBeLessThan(RULES.easy.minimumGap);
  });
});
