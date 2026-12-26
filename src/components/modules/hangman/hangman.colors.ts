import { pick } from '@/libraries/utilities/game/random';

/** A colour that a new colour must stay away from, by at least `minimumDistance`. */
export interface Rival {
  color: string;
  minimumDistance: number;
}

/** The colour of the game card the figure is drawn on. */
export const CARD_BACKGROUND = '#22204c';

const HEX_COLOR_PATTERN = /^#([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i;

/** How far apart two #rrggbb colours look: 0 for the same colour, about 441 for black against white. */
export function colorDistance(firstColor: string, secondColor: string): number {
  const [firstRed, firstGreen, firstBlue] = toChannels(firstColor);
  const [secondRed, secondGreen, secondBlue] = toChannels(secondColor);

  return Math.hypot(firstRed - secondRed, firstGreen - secondGreen, firstBlue - secondBlue);
}

/**
 * A random colour from the palette that clears every rival by its minimum distance. When none does,
 * the colour that comes closest to clearing them all, so a figure always gets a colour.
 */
export function pickDistinctColor(palette: readonly string[], rivals: readonly Rival[]): string {
  const clearing = palette.filter((color) => distanceToNearestRival(color, rivals) >= 0);
  if (clearing.length > 0) return pick(clearing);

  return palette.reduce((best, color) =>
    distanceToNearestRival(color, rivals) > distanceToNearestRival(best, rivals) ? color : best
  );
}

function distanceToNearestRival(color: string, rivals: readonly Rival[]): number {
  return Math.min(
    ...rivals.map((rival) => colorDistance(color, rival.color) - rival.minimumDistance)
  );
}

function toChannels(hexColor: string): [number, number, number] {
  const channels = HEX_COLOR_PATTERN.exec(hexColor)
    ?.slice(1)
    .map((pair) => parseInt(pair, 16));

  if (channels?.length !== 3) {
    throw new Error(`Expected a #rrggbb colour but received "${hexColor}"`);
  }

  return [channels[0] ?? 0, channels[1] ?? 0, channels[2] ?? 0];
}
