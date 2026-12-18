/** How far each arrow key moves something, in the same unit as `step`: down is positive y. */
export function arrowKeySteps(step: number): Record<string, { x: number; y: number }> {
  return {
    ArrowDown: { x: 0, y: step },
    ArrowLeft: { x: -step, y: 0 },
    ArrowRight: { x: step, y: 0 },
    ArrowUp: { x: 0, y: -step },
  };
}
