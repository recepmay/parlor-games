import { clamp } from '@/libraries/utilities/game/collision';

/** The square that is cut out of a photo. The middle is a part of the width and of the height. */
export interface Crop {
  centerX: number;
  centerY: number;
  /** 1 is the largest square that fits in the photo. */
  zoom: number;
}

export interface Size {
  height: number;
  width: number;
}

export const LARGEST_ZOOM = 5;
export const START_CROP: Crop = { centerX: 0.5, centerY: 0.5, zoom: 1 };

/** The side of the square, in pixels of the photo. */
export const cropSide = ({ height, width }: Size, { zoom }: Crop): number =>
  Math.min(height, width) / zoom;

/** The square itself, in pixels of the photo. */
export function cropArea(photo: Size, crop: Crop) {
  const side = cropSide(photo, crop);

  return {
    left: crop.centerX * photo.width - side / 2,
    side,
    top: crop.centerY * photo.height - side / 2,
  };
}

/** Keeps the square inside the photo, so that no edge is ever empty. */
export function fitCrop(photo: Size, crop: Crop): Crop {
  const zoom = clamp(crop.zoom, 1, LARGEST_ZOOM);
  const half = cropSide(photo, { ...crop, zoom }) / 2;
  const [marginX, marginY] = [half / photo.width, half / photo.height];

  return {
    centerX: clamp(crop.centerX, marginX, 1 - marginX),
    centerY: clamp(crop.centerY, marginY, 1 - marginY),
    zoom,
  };
}

/** Drags the photo along by a part of the visible square, so to the right it shows what was left. */
export function moveCrop(photo: Size, crop: Crop, partX: number, partY: number): Crop {
  const side = cropSide(photo, crop);

  return fitCrop(photo, {
    ...crop,
    centerX: crop.centerX - (partX * side) / photo.width,
    centerY: crop.centerY - (partY * side) / photo.height,
  });
}

/** Zooms while the point under the finger stays where it is. `partX` and `partY` count from the middle. */
export function zoomCrop(photo: Size, crop: Crop, zoom: number, partX = 0, partY = 0): Crop {
  const next = clamp(zoom, 1, LARGEST_ZOOM);
  const change = cropSide(photo, crop) - cropSide(photo, { ...crop, zoom: next });

  return fitCrop(photo, {
    centerX: crop.centerX + (partX * change) / photo.width,
    centerY: crop.centerY + (partY * change) / photo.height,
    zoom: next,
  });
}

/** The same square after the photo was turned a quarter to the right. */
export const turnCrop = ({ centerX, centerY, zoom }: Crop): Crop => ({
  centerX: 1 - centerY,
  centerY: centerX,
  zoom,
});
