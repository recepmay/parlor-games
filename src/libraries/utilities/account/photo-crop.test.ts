import { describe, expect, it } from 'vitest';

import {
  cropArea,
  fitCrop,
  LARGEST_ZOOM,
  moveCrop,
  START_CROP,
  turnCrop,
  zoomCrop,
} from './photo-crop';

const WIDE = { height: 400, width: 800 };

describe('a crop', () => {
  it('starts as the largest square in the middle', () => {
    expect(cropArea(WIDE, START_CROP)).toEqual({ left: 200, side: 400, top: 0 });
  });

  it('follows the finger, and stops at the edge of the photo', () => {
    const moved = moveCrop(WIDE, START_CROP, 0.25, 0.25);
    expect(cropArea(WIDE, moved)).toEqual({ left: 100, side: 400, top: 0 });
    expect(cropArea(WIDE, moveCrop(WIDE, START_CROP, 9, 0)).left).toBe(0);
    expect(cropArea(WIDE, moveCrop(WIDE, START_CROP, -9, 0)).left).toBe(400);
  });

  it('zooms around the point under the finger', () => {
    const before = cropArea(WIDE, START_CROP);
    const after = cropArea(WIDE, zoomCrop(WIDE, START_CROP, 2, 0.25, -0.25));
    expect(after.side).toBe(200);
    // The same point of the photo, a quarter right of and above the middle.
    expect(after.left + after.side * 0.75).toBe(before.left + before.side * 0.75);
    expect(after.top + after.side * 0.25).toBe(before.top + before.side * 0.25);
  });

  it('never zooms out of the photo or without end', () => {
    expect(zoomCrop(WIDE, START_CROP, 0.1).zoom).toBe(1);
    expect(zoomCrop(WIDE, START_CROP, 99).zoom).toBe(LARGEST_ZOOM);
    const corner = moveCrop(WIDE, { ...START_CROP, zoom: 4 }, -9, -9);
    const area = cropArea(WIDE, zoomCrop(WIDE, corner, 1));
    expect(area).toEqual({ left: 400, side: 400, top: 0 });
  });

  it('shows the same square after a quarter turn, and is back after four', () => {
    const crop = fitCrop(WIDE, { centerX: 0.75, centerY: 0.4, zoom: 2 });
    expect(turnCrop(crop)).toEqual({ centerX: 0.6, centerY: 0.75, zoom: 2 });
    const back = turnCrop(turnCrop(turnCrop(turnCrop(crop))));
    expect(back.centerX).toBeCloseTo(crop.centerX);
    expect(back.centerY).toBeCloseTo(crop.centerY);
  });
});
