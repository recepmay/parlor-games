// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { START_CROP } from './photo-crop';
import { cutPhoto, openPhoto, toDataAddress, turnPhoto } from './photo-image';

const context = {
  drawImage: vi.fn(),
  fillRect: vi.fn(),
  rotate: vi.fn(),
  translate: vi.fn(),
};

beforeEach(() => {
  vi.clearAllMocks();

  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    context as unknown as ReturnType<HTMLCanvasElement['getContext']>
  );
});

describe('a photo', () => {
  it('is opened the right way up, and made smaller when it is huge', async () => {
    const close = vi.fn();
    const open = vi.fn(() => Promise.resolve({ close, height: 3000, width: 4000 }));
    vi.stubGlobal('createImageBitmap', open);
    const file = new Blob(['photo']);
    const canvas = await openPhoto(file);
    expect([canvas.width, canvas.height]).toEqual([1600, 1200]);
    expect(open).toHaveBeenCalledWith(file, { imageOrientation: 'from-image' });
    expect(close).toHaveBeenCalledOnce();
    const turned = turnPhoto(canvas);
    expect([turned.width, turned.height]).toEqual([1200, 1600]);
  });

  it('is cut out as a small file, or not at all', async () => {
    const photo = document.createElement('canvas');
    photo.width = 800;
    photo.height = 400;
    const save = vi.spyOn(HTMLCanvasElement.prototype, 'toBlob');
    save.mockImplementationOnce((use) => use(new Blob(['small'])));
    expect((await cutPhoto(photo, START_CROP)).size).toBe(5);
    expect(context.drawImage).toHaveBeenCalledWith(photo, 200, 0, 400, 400, 0, 0, 320, 320);
    save.mockImplementationOnce((use) => use(null));
    await expect(cutPhoto(photo, START_CROP)).rejects.toThrow();
  });

  it('needs a browser that can draw', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    expect(() => turnPhoto(document.createElement('canvas'))).toThrow('cannot draw');
  });

  it('becomes an address that can be kept', async () => {
    expect(await toDataAddress(new Blob(['abc']))).toBe('data:image/jpeg;base64,YWJj');
  });
});
