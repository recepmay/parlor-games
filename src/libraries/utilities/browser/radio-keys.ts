import type { KeyboardEvent } from 'react';

const STEPS: Readonly<Record<string, number>> = {
  ArrowDown: 1,
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -1,
};

/**
 * The arrow keys in a group of buttons with the role of a radio button. Returns the position of the
 * new choice, or null for every other key. The buttons have to be neighbours in one element.
 */
export function moveInRadioGroup(
  event: KeyboardEvent<HTMLElement>,
  position: number,
  count: number
): null | number {
  const step = STEPS[event.key];
  if (step === undefined) return null;
  event.preventDefault();
  const next = (position + step + count) % count;
  // The focus goes along, so that the next press starts from the new choice.
  const nextButton = event.currentTarget.parentElement?.children[next];
  if (nextButton instanceof HTMLElement) nextButton.focus();

  return next;
}
