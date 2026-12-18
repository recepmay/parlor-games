import { describe, expect, it } from 'vitest';

import { arrowKeySteps } from './keyboard';

describe('arrowKeySteps', () => {
  it('moves one step along the arrow, with down as positive y', () => {
    const steps = arrowKeySteps(0.25);

    expect(steps.ArrowRight).toEqual({ x: 0.25, y: 0 });
    expect(steps.ArrowLeft).toEqual({ x: -0.25, y: 0 });
    expect(steps.ArrowDown).toEqual({ x: 0, y: 0.25 });
    expect(steps.ArrowUp).toEqual({ x: 0, y: -0.25 });
  });

  it('has nothing for other keys', () => {
    expect(arrowKeySteps(1).Enter).toBeUndefined();
  });
});
