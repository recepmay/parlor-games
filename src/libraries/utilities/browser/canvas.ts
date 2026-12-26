/** A theme colour to read from CSS: the custom property name and a fallback. */
export type ColorSpec = readonly [name: string, fallback: string];

/**
 * Keeps sending a pointer's events to the element it went down on, even after it leaves the element,
 * so that a held press is always seen being released.
 */
export function capturePointer(event: { currentTarget: Element; pointerId: number }): void {
  try {
    event.currentTarget.setPointerCapture(event.pointerId);
  } catch {
    // The pointer has already ended, or this environment cannot capture pointers. Nothing is lost without it.
  }
}

/** A point in game coordinates from a pointer event on a canvas that is scaled by CSS. */
export function pointerToField(
  event: { clientX: number; clientY: number },
  canvas: HTMLElement,
  fieldWidth: number,
  fieldHeight: number
): { x: number; y: number } {
  const bounds = canvas.getBoundingClientRect();

  return {
    x: ((event.clientX - bounds.left) / bounds.width) * fieldWidth,
    y: ((event.clientY - bounds.top) / bounds.height) * fieldHeight,
  };
}

/**
 * The 2D context of a canvas, scaled so drawing code can use the game's own coordinates.
 * Null where there is no canvas, for example under jsdom.
 */
export function prepareContext(
  canvas: HTMLCanvasElement | null,
  scale: number
): CanvasRenderingContext2D | null {
  const context = canvas?.getContext('2d') ?? null;
  context?.setTransform(scale, 0, 0, scale, 0, 0);

  return context;
}

/** Reads each colour of a palette in the theme the canvas stands in, so drawings follow the design system. */
export function readCssColors<Palette extends Record<string, ColorSpec>>(
  spec: Palette,
  canvas: Element | null
): Record<keyof Palette, string> {
  const computed = getComputedStyle(canvas ?? document.documentElement);
  const colors = {} as Record<keyof Palette, string>;

  for (const key of Object.keys(spec) as (keyof Palette)[]) {
    const [name, fallback] = spec[key] as ColorSpec;
    colors[key] = computed.getPropertyValue(name).trim() || fallback;
  }

  return colors;
}
