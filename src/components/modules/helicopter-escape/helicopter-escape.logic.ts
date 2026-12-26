import type { Level } from '@/types/game';

import { rectanglesOverlap } from '@/libraries/utilities/game/collision';

export const FIELD_WIDTH = 480;
export const FIELD_HEIGHT = 300;

/** Distance from the left edge of the field to the middle of the helicopter. */
export const HELICOPTER_X = 110;
export const HELICOPTER_WIDTH = 34;
export const HELICOPTER_HEIGHT = 16;
export const SEGMENT_WIDTH = 16;
export const BAR_WIDTH = 20;

const RISE_ACCELERATION = 900;
const FALL_ACCELERATION = 700;
const MAX_VERTICAL_SPEED = 230;

/** Longest slice of time simulated at once, so that nothing moves through a thin obstacle in one frame. */
const MAX_STEP_SECONDS = 1 / 60;
const PIXELS_PER_METER = 10;
const FLAT_START_SEGMENTS = 10;
const FIRST_BAR_SEGMENT = 36;
const SEGMENTS_BETWEEN_BARS = 18;
const BAR_MARGIN = 10;
const BAR_HEIGHT_SHARE = 0.34;
const MAX_DRIFT = 2.2;
const DRIFT_CHANGE = 1.1;
const WALL_MARGIN = 6;
const SPEED_GAIN_PER_METER = 0.2;
const MAX_SPEED_GAIN = 100;
const GAP_SHRINK_PER_SEGMENT = 0.08;
const GENERATE_AHEAD = SEGMENT_WIDTH * 4;
const KEEP_BEHIND = SEGMENT_WIDTH * 4;

export interface Bar {
  height: number;
  /** Left edge in world coordinates. */
  x: number;
  y: number;
}

export type Event = 'crashed';

export interface Generator {
  center: number;
  drift: number;
}

export interface Play {
  bars: Bar[];
  firstSegmentIndex: number;
  generator: Generator;
  /** Vertical position of the middle of the helicopter. */
  helicopterY: number;
  holding: boolean;
  /** The next cave segment to make. Segment `index` starts at `index * SEGMENT_WIDTH` in world coordinates. */
  nextSegmentIndex: number;
  /** How far the world has scrolled, in pixels. */
  scroll: number;
  /** Segments by index, starting from `firstSegmentIndex`. */
  segments: Segment[];
  status: 'lost' | 'playing';
  verticalSpeed: number;
}

export interface Rules {
  goal: number;
  minimumGap: number;
  startGap: number;
  startSpeed: number;
}

export interface Segment {
  ceiling: number;
  floor: number;
}

export interface StepResult {
  events: Event[];
  play: Play;
}

export const RULES: Record<Level, Rules> = {
  easy: { goal: 300, minimumGap: 120, startGap: 210, startSpeed: 150 },
  hard: { goal: 800, minimumGap: 96, startGap: 170, startSpeed: 210 },
  medium: { goal: 500, minimumGap: 108, startGap: 190, startSpeed: 180 },
  veryEasy: { goal: 150, minimumGap: 135, startGap: 230, startSpeed: 125 },
  veryHard: { goal: 1100, minimumGap: 92, startGap: 155, startSpeed: 235 },
};

export const distanceOf = (play: Play) => Math.floor(play.scroll / PIXELS_PER_METER);

export const speedOf = (play: Play, rules: Rules) =>
  rules.startSpeed + Math.min(MAX_SPEED_GAIN, distanceOf(play) * SPEED_GAIN_PER_METER);

export const gapAt = (segmentIndex: number, rules: Rules) =>
  Math.max(rules.minimumGap, rules.startGap - segmentIndex * GAP_SHRINK_PER_SEGMENT);

export function newPlay(rules: Rules, random: () => number = Math.random): Play {
  return extend(
    {
      bars: [],
      firstSegmentIndex: 0,
      generator: { center: FIELD_HEIGHT / 2, drift: 0 },
      helicopterY: FIELD_HEIGHT / 2,
      holding: false,
      nextSegmentIndex: 0,
      scroll: 0,
      segments: [],
      status: 'playing',
      verticalSpeed: 0,
    },
    rules,
    random
  );
}

/** Makes cave until it reaches past the right edge of the field. */
function extend(play: Play, rules: Rules, random: () => number): Play {
  let extended = play;

  while (
    extended.nextSegmentIndex * SEGMENT_WIDTH <
    extended.scroll + FIELD_WIDTH + GENERATE_AHEAD
  ) {
    extended = generateSegment(extended, rules, random);
  }

  return extended;
}

/** Makes the next cave segment, and a bar to go with it now and then. The cave wanders, and narrows as it goes on. */
function generateSegment(play: Play, rules: Rules, random: () => number): Play {
  const index = play.nextSegmentIndex;
  const gap = gapAt(index, rules);
  const lowest = gap / 2 + WALL_MARGIN;
  const highest = FIELD_HEIGHT - gap / 2 - WALL_MARGIN;
  let { center, drift } = play.generator;

  if (index >= FLAT_START_SEGMENTS) {
    drift = Math.max(-MAX_DRIFT, Math.min(MAX_DRIFT, drift + (random() - 0.5) * DRIFT_CHANGE));
    center += drift;

    if (center < lowest || center > highest) {
      center = Math.max(lowest, Math.min(highest, center));
      drift = -drift;
    }
  }

  const segment: Segment = { ceiling: center - gap / 2, floor: center + gap / 2 };
  const bars = [...play.bars];

  const isBarSegment =
    index >= FIRST_BAR_SEGMENT && (index - FIRST_BAR_SEGMENT) % SEGMENTS_BETWEEN_BARS === 0;

  if (isBarSegment) {
    const height = gap * BAR_HEIGHT_SHARE;
    const space = segment.floor - segment.ceiling - BAR_MARGIN * 2 - height;
    bars.push({
      height,
      x: index * SEGMENT_WIDTH,
      y: segment.ceiling + BAR_MARGIN + random() * space,
    });
  }

  return {
    ...play,
    bars,
    generator: { center, drift },
    nextSegmentIndex: index + 1,
    segments: [...play.segments, segment],
  };
}

export const setHolding = (play: Play, holding: boolean): Play =>
  play.status === 'playing' && play.holding !== holding ? { ...play, holding } : play;

export const segmentAt = (play: Play, segmentIndex: number): Segment | undefined =>
  play.segments[segmentIndex - play.firstSegmentIndex];

/** Scrolls the world and moves the helicopter by `seconds`. `random` (0 up to 1) shapes new cave, and is a parameter for tests. */
export function advance(
  play: Play,
  seconds: number,
  rules: Rules,
  random: () => number = Math.random
): StepResult {
  if (play.status !== 'playing') return { events: [], play };
  let current = play;
  let remaining = seconds;

  while (remaining > 0) {
    const slice = Math.min(MAX_STEP_SECONDS, remaining);
    remaining -= slice;
    current = extend(step(current, slice, rules), rules, random);
    if (hitsAnything(current)) return { events: ['crashed'], play: { ...current, status: 'lost' } };
  }

  const firstKept = Math.floor((current.scroll - KEEP_BEHIND) / SEGMENT_WIDTH);
  const dropped = Math.max(0, firstKept - current.firstSegmentIndex);

  return {
    events: [],
    play: {
      ...current,
      bars: current.bars.filter((bar) => bar.x + BAR_WIDTH > current.scroll - KEEP_BEHIND),
      firstSegmentIndex: current.firstSegmentIndex + dropped,
      segments: current.segments.slice(dropped),
    },
  };
}

/** Whether the helicopter touches the cave or a bar. */
export function hitsAnything(play: Play): boolean {
  const left = play.scroll + HELICOPTER_X - HELICOPTER_WIDTH / 2;
  const right = left + HELICOPTER_WIDTH;
  const top = play.helicopterY - HELICOPTER_HEIGHT / 2;
  const bottom = top + HELICOPTER_HEIGHT;
  const lastIndex = Math.floor(right / SEGMENT_WIDTH);

  for (let index = Math.floor(left / SEGMENT_WIDTH); index <= lastIndex; index++) {
    const segment = segmentAt(play, index);
    if (segment && (top < segment.ceiling || bottom > segment.floor)) return true;
  }

  const helicopter = { height: HELICOPTER_HEIGHT, width: HELICOPTER_WIDTH, x: left, y: top };

  return play.bars.some((bar) =>
    rectanglesOverlap(helicopter, { height: bar.height, width: BAR_WIDTH, x: bar.x, y: bar.y })
  );
}

function step(play: Play, seconds: number, rules: Rules): Play {
  const acceleration = play.holding ? -RISE_ACCELERATION : FALL_ACCELERATION;

  const verticalSpeed = Math.max(
    -MAX_VERTICAL_SPEED,
    Math.min(MAX_VERTICAL_SPEED, play.verticalSpeed + acceleration * seconds)
  );

  return {
    ...play,
    helicopterY: play.helicopterY + verticalSpeed * seconds,
    scroll: play.scroll + speedOf(play, rules) * seconds,
    verticalSpeed,
  };
}
