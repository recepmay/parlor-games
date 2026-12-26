/**
 * Lets at most `limit` things through in any `windowMilliseconds`. Used so one person cannot flood
 * a room with chat lines, on the sender's side (to tell them) and on the host's side (to be sure).
 */
export interface RateLimiter {
  /** Records the attempt and says whether it is allowed. A refused attempt is not recorded. */
  tryTake: () => boolean;
}

export function createRateLimiter(
  limit: number,
  windowMilliseconds: number,
  now: () => number = Date.now
): RateLimiter {
  let times: number[] = [];

  return {
    tryTake: () => {
      const current = now();
      times = times.filter((time) => current - time < windowMilliseconds);
      if (times.length >= limit) return false;
      times.push(current);

      return true;
    },
  };
}
