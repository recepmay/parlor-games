// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import TrackPiece from './track-piece';
import { TRACK_PIECE_STUB } from './track-piece.stubs';

const pathsOf = (container: HTMLElement) =>
  [...container.querySelectorAll('path')].map((path) => path.getAttribute('d'));

describe('TrackPiece', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(<TrackPiece {...TRACK_PIECE_STUB} />);

    expect(await axe(container)).toHaveNoViolations();
  });

  it('draws a straight line between opposite sides', () => {
    const { container } = render(<TrackPiece sides={['top', 'bottom']} />);

    expect(pathsOf(container)[0]).toBe('M50 0 L50 100');
  });

  it('draws a curve between neighbouring sides', () => {
    const { container } = render(<TrackPiece sides={['top', 'right']} />);

    expect(pathsOf(container)[0]).toBe('M50 0 Q50 50 100 50');
  });

  it('draws a stub from one side to the middle', () => {
    const { container } = render(<TrackPiece sides={['left']} />);

    expect(pathsOf(container)[0]).toBe('M0 50 L50 50');
  });

  it('draws a dot when the piece reaches no side', () => {
    const { container } = render(<TrackPiece sides={[]} />);

    expect(container.querySelector('circle')).not.toBeNull();
  });
});
