import { describe, expect, it } from 'vitest';

import { colorDistance, pickDistinctColor } from './hangman.colors';

describe('colorDistance', () => {
  it('is zero for the same colour and large for opposites', () => {
    expect(colorDistance('#336699', '#336699')).toBe(0);
    expect(colorDistance('#000000', '#ffffff')).toBeCloseTo(441.67, 1);
  });

  it('rejects colours that are not #rrggbb', () => {
    expect(() => colorDistance('red', '#ffffff')).toThrow();
  });
});

describe('pickDistinctColor', () => {
  const palette = ['#f6d3b3', '#efe2b5', '#2f3a8f'];

  it('never picks a colour too close to a rival', () => {
    for (let attempt = 0; attempt < 50; attempt += 1) {
      const color = pickDistinctColor(palette, [{ color: '#f6d3b3', minimumDistance: 80 }]);

      expect(color).toBe('#2f3a8f');
    }
  });

  it('falls back to the colour that is furthest away when none clears the rivals', () => {
    const color = pickDistinctColor(palette, [{ color: '#f6d3b3', minimumDistance: 500 }]);

    expect(color).toBe('#2f3a8f');
  });
});
