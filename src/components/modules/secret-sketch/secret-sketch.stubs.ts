import { vi } from 'vitest';

/** The calls the drawing board makes on its canvas, recorded so that tests can check them. */
export interface CanvasStub {
  fillRect: ReturnType<typeof vi.fn>;
  lineTo: ReturnType<typeof vi.fn>;
  stroke: ReturnType<typeof vi.fn>;
  strokeStyles: string[];
}

/** jsdom has no canvas, so give every canvas a recording stand-in and a fixed size on screen. */
export function stubCanvas(): CanvasStub {
  const stub: CanvasStub = {
    fillRect: vi.fn(),
    lineTo: vi.fn(),
    stroke: vi.fn(),
    strokeStyles: [],
  };

  const context = {
    beginPath: vi.fn(),
    fillRect: stub.fillRect,
    lineTo: stub.lineTo,
    moveTo: vi.fn(),
    stroke: stub.stroke,
    set strokeStyle(value: string) {
      stub.strokeStyles.push(value);
    },
  };

  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    context as unknown as CanvasRenderingContext2D
  );
  HTMLCanvasElement.prototype.setPointerCapture = vi.fn();
  vi.spyOn(HTMLCanvasElement.prototype, 'getBoundingClientRect').mockReturnValue({
    bottom: 450,
    height: 450,
    left: 0,
    right: 600,
    toJSON: () => ({}),
    top: 0,
    width: 600,
    x: 0,
    y: 0,
  });

  return stub;
}
