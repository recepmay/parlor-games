/** A point in the 0–100 square every shape is drawn in. */
export type Point = readonly [number, number];

const roundToHundredth = (value: number) => Math.round(value * 100) / 100;

export const createPoint = (x: number, y: number): Point => [
  roundToHundredth(x),
  roundToHundredth(y),
];
