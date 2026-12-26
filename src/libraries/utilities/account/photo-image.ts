import { type Crop, cropArea } from './photo-crop';

/** Large enough for the biggest place it is shown at, on a sharp screen. */
const PHOTO_SIDE = 320;
const PHOTO_QUALITY = 0.88;
/** A phone makes photos of 50 megapixels. More than this is not needed to cut out a small square. */
const LONGEST_SIDE = 1600;
export const LARGEST_FILE_BYTES = 25 * 1024 * 1024;

const contextOf = (canvas: HTMLCanvasElement): CanvasRenderingContext2D => {
  const context = canvas.getContext('2d');
  if (!context) throw new Error('This browser cannot draw.');

  return context;
};

/**
 * The chosen square as a small file. It is drawn anew, so nothing that a camera hides in a photo,
 * such as the place where it was taken, goes along.
 */
export function cutPhoto(photo: HTMLCanvasElement, crop: Crop): Promise<Blob> {
  const canvas = createCanvas(PHOTO_SIDE, PHOTO_SIDE);
  drawCrop(canvas, photo, crop);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('The photo could not be made.'))),
      'image/jpeg',
      PHOTO_QUALITY
    );
  });
}

export function drawCrop(canvas: HTMLCanvasElement, photo: HTMLCanvasElement, crop: Crop) {
  const { left, side, top } = cropArea(photo, crop);
  const context = contextOf(canvas);
  context.imageSmoothingQuality = 'high';
  context.drawImage(photo, left, top, side, side, 0, 0, canvas.width, canvas.height);
}

/** Opens a photo from the device, the right way up. Throws when the browser cannot read it. */
export async function openPhoto(file: Blob): Promise<HTMLCanvasElement> {
  const picture = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const scale = Math.min(1, LONGEST_SIDE / Math.max(picture.width, picture.height));
  const canvas = createCanvas(picture.width * scale, picture.height * scale);
  const context = contextOf(canvas);
  // What is see-through would turn black in the kind of file the photo is kept in.
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.imageSmoothingQuality = 'high';
  context.drawImage(picture, 0, 0, canvas.width, canvas.height);
  picture.close();

  return canvas;
}

/** A small file as an address that can be shown and kept as text. */
export async function toDataAddress(file: Blob): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const signs = Array.from(bytes, (byte) => String.fromCharCode(byte)).join('');

  return `data:image/jpeg;base64,${btoa(signs)}`;
}

/** The photo turned a quarter to the right. */
export function turnPhoto(photo: HTMLCanvasElement): HTMLCanvasElement {
  const canvas = createCanvas(photo.height, photo.width);
  const context = contextOf(canvas);
  context.translate(canvas.width, 0);
  context.rotate(Math.PI / 2);
  context.drawImage(photo, 0, 0);

  return canvas;
}

function createCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));

  return canvas;
}
