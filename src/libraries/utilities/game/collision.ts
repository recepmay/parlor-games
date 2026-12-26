export interface Rectangle {
  height: number;
  width: number;
  x: number;
  y: number;
}

/** Whether a circle touches or overlaps a rectangle. */
export function circleHitsRectangle(
  centerX: number,
  centerY: number,
  radius: number,
  rectangle: Rectangle
): boolean {
  const nearestX = Math.max(rectangle.x, Math.min(centerX, rectangle.x + rectangle.width));
  const nearestY = Math.max(rectangle.y, Math.min(centerY, rectangle.y + rectangle.height));
  const offsetX = centerX - nearestX;
  const offsetY = centerY - nearestY;

  return offsetX * offsetX + offsetY * offsetY <= radius * radius;
}

/** Whether two rectangles share any area. Rectangles that only touch edges do not overlap. */
export function rectanglesOverlap(first: Rectangle, second: Rectangle): boolean {
  return (
    first.x < second.x + second.width &&
    first.x + first.width > second.x &&
    first.y < second.y + second.height &&
    first.y + first.height > second.y
  );
}

export const clamp = (value: number, minimum: number, maximum: number) =>
  Math.min(maximum, Math.max(minimum, value));
