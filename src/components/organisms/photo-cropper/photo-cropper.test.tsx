// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { cutPhoto, drawCrop, turnPhoto } from '@/libraries/utilities/account/photo-image';

import PhotoCropper from './photo-cropper';
import { createPhotoCropperStub } from './photo-cropper.stubs';

vi.mock('@/libraries/utilities/account/photo-image', () => ({
  cutPhoto: vi.fn(() => Promise.resolve(new Blob(['photo']))),
  drawCrop: vi.fn(),
  turnPhoto: vi.fn((photo: HTMLCanvasElement) => photo),
}));

const crop = () => vi.mocked(drawCrop).mock.lastCall?.[2];
const area = () => screen.getByRole('button', { name: /^Photo\./ });

const renderCropper = (changes = {}) =>
  render(<PhotoCropper {...createPhotoCropperStub()} {...changes} />, { wrapper: I18nProvider });

beforeEach(() => {
  vi.clearAllMocks();
  HTMLElement.prototype.setPointerCapture = () => undefined;

  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
    height: 100,
    left: 0,
    top: 0,
    width: 100,
  } as DOMRect);
});

const point = (type: 'pointerDown' | 'pointerMove' | 'pointerUp', x: number, y = 50, id = 1) =>
  fireEvent(
    area(),
    Object.assign(new MouseEvent(type.toLowerCase(), { bubbles: true, clientX: x, clientY: y }), {
      pointerId: id,
    })
  );

describe('PhotoCropper', () => {
  it('starts in the middle, without accessibility violations', async () => {
    const { container } = renderCropper();
    expect(crop()).toEqual({ centerX: 0.5, centerY: 0.5, zoom: 1 });
    expect(screen.getByRole('heading', { name: 'Cut out your photo' })).toHaveFocus();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('is moved by dragging and with the keys', () => {
    renderCropper();
    point('pointerDown', 50);
    point('pointerMove', 70);
    point('pointerUp', 70);
    expect(crop()?.centerX).toBeCloseTo(0.4);
    // Nothing is pressed any more.
    point('pointerMove', 10);
    expect(crop()?.centerX).toBeCloseTo(0.4);
    fireEvent.keyDown(area(), { key: 'ArrowRight' });
    expect(crop()?.centerX).toBeCloseTo(0.425);
  });

  it('brings the spot that was tapped to the middle', () => {
    renderCropper();
    point('pointerDown', 90);
    point('pointerUp', 90);
    expect(crop()?.centerX).toBeCloseTo(0.7);
  });

  it('zooms with two fingers, the slider, the wheel and the keys', () => {
    renderCropper();
    point('pointerDown', 40);
    point('pointerDown', 60, 50, 2);
    point('pointerMove', 80, 50, 2);
    point('pointerUp', 80, 50, 2);
    point('pointerUp', 40);
    expect(crop()?.zoom).toBeCloseTo(2);
    fireEvent.change(screen.getByRole('slider', { name: 'Zoom' }), { target: { value: '3' } });
    expect(crop()?.zoom).toBe(3);
    fireEvent.keyDown(area(), { key: '-' });
    expect(crop()?.zoom).toBeCloseTo(2.9);
    fireEvent.wheel(area(), { deltaY: -100 });
    expect(crop()?.zoom).toBeGreaterThan(3.5);
  });

  it('turns the photo, and gives the chosen part', async () => {
    const onSave = vi.fn();
    renderCropper({ onSave });
    fireEvent.click(screen.getByRole('button', { name: 'Turn' }));
    expect(turnPhoto).toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Save photo' }));
    await waitFor(() => expect(onSave).toHaveBeenCalledWith(expect.any(Blob)));
    expect(cutPhoto).toHaveBeenCalledOnce();
  });

  it('can be left', () => {
    const onCancel = vi.fn();
    renderCropper({ onCancel });
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalledOnce();
  });
});
