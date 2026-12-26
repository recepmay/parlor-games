// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { useRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useHeightFloor } from './use-height-floor';

type Report = (entries: { contentRect: { height: number; width: number } }[]) => void;

let report: Report = () => undefined;

const measure = (height: number, width = 300) => report([{ contentRect: { height, width } }]);

function Box({ resetKey = 'cpu' }: { resetKey?: string }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  useHeightFloor(boxRef, contentRef, resetKey);

  return (
    <div data-testid="box" ref={boxRef}>
      <div ref={contentRef} />
    </div>
  );
}

describe('useHeightFloor', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: Report) {
          report = callback;
        }
        disconnect = () => undefined;
        observe = () => undefined;
      }
    );
  });

  afterEach(() => vi.unstubAllGlobals());

  it('keeps the height when the content gets shorter', () => {
    render(<Box />);

    measure(400);
    measure(340);

    expect(screen.getByTestId('box').style.minHeight).toBe('400px');
  });

  it('lets go when a much shorter screen follows, such as a pass screen after a board', () => {
    render(<Box />);

    measure(900);
    measure(440);

    expect(screen.getByTestId('box').style.minHeight).toBe('440px');
  });

  it('starts again when the width changes', () => {
    render(<Box />);

    measure(400);
    measure(340, 600);

    expect(screen.getByTestId('box').style.minHeight).toBe('340px');
  });

  it('starts again for other settings', () => {
    const { rerender } = render(<Box />);
    measure(400);

    rerender(<Box resetKey="local" />);
    measure(340);

    expect(screen.getByTestId('box').style.minHeight).toBe('340px');
  });
});
