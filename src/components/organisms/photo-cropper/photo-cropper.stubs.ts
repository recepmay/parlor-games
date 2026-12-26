import type { PhotoCropperProps } from './photo-cropper';

/** Needs a browser, or something like it. */
export function createPhotoCropperStub(): PhotoCropperProps {
  const photo = document.createElement('canvas');
  photo.width = 800;
  photo.height = 400;

  return { onCancel: () => undefined, onSave: () => undefined, photo };
}
