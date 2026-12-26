'use client';

import { type KeyboardEvent, type PointerEvent, useEffect, useId, useRef, useState } from 'react';

import RangeField from '@/components/atoms/range-field/range-field';
import Text from '@/components/atoms/text/text';
import Button from '@/components/molecules/button/button';
import { useT } from '@/libraries/contexts/i18n-context';
import {
  LARGEST_ZOOM,
  moveCrop,
  START_CROP,
  turnCrop,
  zoomCrop,
} from '@/libraries/utilities/account/photo-crop';
import { cutPhoto, drawCrop, turnPhoto } from '@/libraries/utilities/account/photo-image';
import { focusOnMount } from '@/libraries/utilities/browser/focus';

import styles from './photo-cropper.module.scss';

export interface PhotoCropperProps {
  isBusy?: boolean;
  onCancel: () => void;
  /** Gets the chosen square as a small file. */
  onSave: (photo: Blob) => void;
  photo: HTMLCanvasElement;
}

interface Point {
  x: number;
  y: number;
}

/** Sharp on every screen. */
const CANVAS_SIDE = 640;
const KEY_STEP = 0.05;
const ZOOM_STEP = 0.1;
/** Moving less than this part of the square is a tap. */
const TAP_LIMIT = 0.02;

const KEY_MOVES: Readonly<Record<string, readonly [number, number]>> = {
  ArrowDown: [0, -KEY_STEP],
  ArrowLeft: [KEY_STEP, 0],
  ArrowRight: [-KEY_STEP, 0],
  ArrowUp: [0, KEY_STEP],
};

const distanceOf = ([first, second]: readonly Point[]): number =>
  first && second ? Math.hypot(first.x - second.x, first.y - second.y) : 0;

const middleOf = (points: readonly Point[]): Point => ({
  x: points.reduce((sum, { x }) => sum + x, 0) / points.length,
  y: points.reduce((sum, { y }) => sum + y, 0) / points.length,
});

/** Where something happens, as a part of the square, counted from its middle. */
function partOf(
  square: Element,
  { clientX, clientY }: Pick<MouseEvent, 'clientX' | 'clientY'>
): Point {
  const { height, left, top, width } = square.getBoundingClientRect();

  return {
    x: (clientX - left) / (width || 1) - 0.5,
    y: (clientY - top) / (height || 1) - 0.5,
  };
}

/**
 * Cuts a square out of a photo: dragging, pinching, tapping, the wheel and the keyboard all work. The
 * photo stays on the device until it is saved.
 */
function PhotoCropper({ isBusy = false, onCancel, onSave, photo: opened }: PhotoCropperProps) {
  const { t } = useT();
  const helpId = useId();
  const [{ crop, photo }, setView] = useState({ crop: START_CROP, photo: opened });
  const canvas = useRef<HTMLCanvasElement>(null);
  const area = useRef<HTMLButtonElement>(null);
  const fingers = useRef(new Map<number, Point>());
  const movedBy = useRef(0);

  useEffect(() => {
    if (canvas.current) drawCrop(canvas.current, photo, crop);
  }, [crop, photo]);

  // React listens to the wheel in a way that cannot keep the page from scrolling along.
  useEffect(() => {
    const element = area.current;
    if (!element) return undefined;

    const zoomWithWheel = (event: WheelEvent) => {
      event.preventDefault();
      const { x, y } = partOf(element, event);
      setView((view) => ({
        ...view,
        crop: zoomCrop(view.photo, view.crop, view.crop.zoom * Math.exp(-event.deltaY / 400), x, y),
      }));
    };

    element.addEventListener('wheel', zoomWithWheel, { passive: false });

    return () => element.removeEventListener('wheel', zoomWithWheel);
  }, []);

  const press = (event: PointerEvent<HTMLButtonElement>) => {
    if (fingers.current.size === 0) movedBy.current = 0;
    fingers.current.set(event.pointerId, partOf(event.currentTarget, event));
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const drag = (event: PointerEvent<HTMLButtonElement>) => {
    if (!fingers.current.has(event.pointerId)) return;
    const before = [...fingers.current.values()];
    fingers.current.set(event.pointerId, partOf(event.currentTarget, event));
    const after = [...fingers.current.values()];
    const [from, to] = [middleOf(before), middleOf(after)];
    const growth = distanceOf(before) > 0 ? distanceOf(after) / distanceOf(before) : 1;
    movedBy.current += Math.hypot(to.x - from.x, to.y - from.y) + Math.abs(growth - 1);

    setView((view) => {
      const moved = moveCrop(view.photo, view.crop, to.x - from.x, to.y - from.y);

      return { ...view, crop: zoomCrop(view.photo, moved, moved.zoom * growth, to.x, to.y) };
    });
  };

  const release = (event: PointerEvent<HTMLButtonElement>) => {
    const isTap =
      event.type === 'pointerup' && fingers.current.size === 1 && movedBy.current < TAP_LIMIT;

    fingers.current.delete(event.pointerId);
    if (!isTap) return;
    const { x, y } = partOf(event.currentTarget, event);
    setView((view) => ({ ...view, crop: moveCrop(view.photo, view.crop, -x, -y) }));
  };

  const pressKey = (event: KeyboardEvent<HTMLButtonElement>) => {
    const move = KEY_MOVES[event.key];
    const zoomBy = event.key === '+' || event.key === '=' ? 1 : event.key === '-' ? -1 : 0;
    if (!move && zoomBy === 0) return;
    event.preventDefault();

    setView((view) => ({
      ...view,
      crop: move
        ? moveCrop(view.photo, view.crop, ...move)
        : zoomCrop(view.photo, view.crop, view.crop.zoom + zoomBy * ZOOM_STEP),
    }));
  };

  return (
    <div className={styles.root}>
      <h3 className={styles.title} ref={focusOnMount} tabIndex={-1}>
        {t('account.crop.title')}
      </h3>

      <button
        aria-describedby={helpId}
        aria-label={t('account.crop.area')}
        className={styles.area}
        onKeyDown={pressKey}
        onPointerCancel={release}
        onPointerDown={press}
        onPointerMove={drag}
        onPointerUp={release}
        ref={area}
        type="button"
      >
        <canvas className={styles.canvas} height={CANVAS_SIDE} ref={canvas} width={CANVAS_SIDE} />
      </button>

      <div className={styles.controls}>
        <Text id={helpId} size="sm" tone="muted">
          {t('account.crop.help')}
        </Text>

        <div className={styles.zoomRow}>
          <RangeField
            label={t('account.crop.zoom')}
            max={LARGEST_ZOOM}
            min={1}
            onChange={(zoom) =>
              setView((view) => ({ ...view, crop: zoomCrop(view.photo, view.crop, zoom) }))
            }
            step={0.05}
            value={crop.zoom}
          />

          <Button
            icon="turn"
            onClick={() =>
              setView((view) => ({ crop: turnCrop(view.crop), photo: turnPhoto(view.photo) }))
            }
            size="sm"
            variant="secondary"
          >
            {t('account.crop.turn')}
          </Button>
        </div>

        <div className={styles.actions}>
          <Button
            icon="check"
            isBusy={isBusy}
            onClick={() => void cutPhoto(photo, crop).then(onSave)}
            variant="accent"
          >
            {t(isBusy ? 'account.crop.saving' : 'account.crop.save')}
          </Button>

          <Button isBusy={isBusy} onClick={onCancel} variant="secondary">
            {t('account.crop.cancel')}
          </Button>
        </div>
      </div>
    </div>
  );
}

PhotoCropper.displayName = 'PhotoCropper';

export default PhotoCropper;
