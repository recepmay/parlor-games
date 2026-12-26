/**
 * Calls back at a steady pace, but only while the tab is in view, so a round does not run out while
 * nobody is looking. Returns a function that stops it, ready to be returned from an effect.
 */
export function startVisibleInterval(callback: () => void, paceMilliseconds: number): () => void {
  const timer = setInterval(() => {
    if (!document.hidden) callback();
  }, paceMilliseconds);

  return () => clearInterval(timer);
}
