import type { Shape } from './spot-the-difference.logic';

const STAR_POINTS = 5;
const STAR_INNER_RATIO = 0.45;

const asPoints = (points: readonly { x: number; y: number }[]): string =>
  points.map((point) => `${point.x.toFixed(2)},${point.y.toFixed(2)}`).join(' ');

/** The corners of a triangle or star shape, as an SVG `points` value. Squares and circles have no corners to list. */
export function polygonPoints(shape: Shape): null | string {
  if (shape.kind === 'triangle') {
    return asPoints(
      [0, 1, 2].map((corner) => cornerAt(shape, shape.radius, (corner * 360) / 3 + shape.rotation))
    );
  }

  if (shape.kind === 'star') {
    return asPoints(
      Array.from({ length: STAR_POINTS * 2 }, (_, index) =>
        cornerAt(
          shape,
          index % 2 === 0 ? shape.radius : shape.radius * STAR_INNER_RATIO,
          (index * 360) / (STAR_POINTS * 2) + shape.rotation
        )
      )
    );
  }

  return null;
}

/** A point on a circle around the shape. Zero degrees points straight up. */
function cornerAt(shape: Shape, distance: number, degrees: number) {
  const radians = (degrees * Math.PI) / 180;

  return { x: shape.x + distance * Math.sin(radians), y: shape.y - distance * Math.cos(radians) };
}
