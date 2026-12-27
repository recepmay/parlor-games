/** The part of a rectangle that matters here. */
export interface Edges {
  bottom: number;
  left: number;
  right: number;
  top: number;
}

/**
 * Where the message has to go so that there is always some room between it and the result: the distance
 * from the top of the screen, or null when its usual place is free. Below the result, or above it when
 * the screen ends there.
 */
export function topBeside(
  message: Edges,
  result: Edges,
  { gap, screenHeight }: { gap: number; screenHeight: number }
): null | number {
  const isFree =
    message.bottom + gap <= result.top ||
    message.top >= result.bottom + gap ||
    message.right + gap <= result.left ||
    message.left >= result.right + gap;

  if (isFree) return null;
  const height = message.bottom - message.top;
  const below = result.bottom + gap;

  return below + height + gap <= screenHeight ? below : Math.max(gap, result.top - gap - height);
}
