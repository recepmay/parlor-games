'use client';

import classNames from 'classnames';
import {
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  useEffect,
  useRef,
  useState,
} from 'react';

import type { GeoPoint } from '@/libraries/utilities/game/geo';

import Button from '@/components/molecules/button/button';

import {
  clampView,
  gridStep,
  mapToPoint,
  type MapView,
  pointToMap,
  viewAround,
  viewHeight,
  WHOLE_WORLD,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  zoomView,
} from './pin-map.geo';
import styles from './pin-map.module.scss';
import { useLandPath } from './use-land-path';

export interface PinMapLabels {
  hint: string;
  map: string;
  reset: string;
  zoomIn: string;
  zoomOut: string;
}

export interface PinMapProps {
  /** When set, the view moves to frame these points (used to show the answer). */
  fitPoints?: null | readonly GeoPoint[];
  labels: PinMapLabels;
  markers: readonly PinMarker[];
  /** Called with the clicked location. Leave out, or set `disabled`, to make the map look-only. */
  onPlace?: (point: GeoPoint) => void;
  /** Changing this puts the view back to the whole world. */
  resetKey: number | string;
}

export interface PinMarker extends GeoPoint {
  id: string;
  label: string;
  tone: PinTone;
}

export type PinTone = 'answer' | 'cpu' | 'you';

const DRAG_THRESHOLD_PX = 5;
const BUTTON_ZOOM = 0.5;
const WHEEL_ZOOM = 0.0015;
const KEY_PAN_SHARE = 0.15;

interface Drag {
  moved: boolean;
  startClientX: number;
  startClientY: number;
  startView: MapView;
}

function PinMap({ fitPoints, labels, markers, onPlace, resetKey }: PinMapProps) {
  const [view, setView] = useState<MapView>(WHOLE_WORLD);
  const svgRef = useRef<SVGSVGElement>(null);
  const dragRef = useRef<Drag | null>(null);
  const viewRef = useRef(view);
  const land = useLandPath();

  useEffect(() => {
    viewRef.current = view;
  });

  // Re-frame the map when the round changes or the answer is revealed. Done while rendering, which React prefers to an effect that sets state.
  const fitKey = fitPoints ? fitPoints.map((point) => `${point.lat},${point.lng}`).join('|') : '';
  const syncKey = `${resetKey}#${fitKey}`;
  const [syncedKey, setSyncedKey] = useState(syncKey);

  if (syncedKey !== syncKey) {
    setSyncedKey(syncKey);
    setView(fitPoints ? viewAround(fitPoints) : WHOLE_WORLD);
  }

  const toMapUnits = (clientX: number, clientY: number, current: MapView) => {
    const rect = (svgRef.current as SVGSVGElement).getBoundingClientRect();

    return {
      x: current.x + ((clientX - rect.left) / rect.width) * current.width,
      y: current.y + ((clientY - rect.top) / rect.height) * viewHeight(current.width),
    };
  };

  // React attaches wheel listeners as passive, which stops preventDefault, so the page would scroll while zooming.
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const anchor = toMapUnits(event.clientX, event.clientY, viewRef.current);
      setView((current) =>
        zoomView(current, Math.exp(event.deltaY * WHEEL_ZOOM), anchor.x, anchor.y)
      );
    };

    svg.addEventListener('wheel', onWheel, { passive: false });

    return () => svg.removeEventListener('wheel', onWheel);
  }, []);

  const onPointerDown = (event: ReactPointerEvent<SVGSVGElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      moved: false,
      startClientX: event.clientX,
      startClientY: event.clientY,
      startView: viewRef.current,
    };
  };

  const onPointerMove = (event: ReactPointerEvent<SVGSVGElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const deltaX = event.clientX - drag.startClientX;
    const deltaY = event.clientY - drag.startClientY;
    if (!drag.moved && Math.hypot(deltaX, deltaY) < DRAG_THRESHOLD_PX) return;
    drag.moved = true;
    const rect = (svgRef.current as SVGSVGElement).getBoundingClientRect();
    const unitsPerPixel = drag.startView.width / rect.width;
    setView(
      clampView({
        ...drag.startView,
        x: drag.startView.x - deltaX * unitsPerPixel,
        y: drag.startView.y - deltaY * unitsPerPixel,
      })
    );
  };

  const onPointerUp = (event: ReactPointerEvent<SVGSVGElement>) => {
    const drag = dragRef.current;
    dragRef.current = null;
    if (!drag || drag.moved || !onPlace) return;
    const spot = toMapUnits(event.clientX, event.clientY, viewRef.current);
    onPlace(mapToPoint(spot.x, spot.y));
  };

  const zoomBy = (factor: number) => {
    setView((current) =>
      zoomView(
        current,
        factor,
        current.x + current.width / 2,
        current.y + viewHeight(current.width) / 2
      )
    );
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = view.width * KEY_PAN_SHARE;

    const moves: Record<string, [number, number]> = {
      ArrowDown: [0, step],
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
    };

    const move = moves[event.key];

    if (move) {
      event.preventDefault();
      setView((current) =>
        clampView({ ...current, x: current.x + move[0], y: current.y + move[1] })
      );
    } else if (event.key === '+' || event.key === '=') {
      event.preventDefault();
      zoomBy(BUTTON_ZOOM);
    } else if (event.key === '-' || event.key === '_') {
      event.preventDefault();
      zoomBy(1 / BUTTON_ZOOM);
    } else if ((event.key === 'Enter' || event.key === ' ') && onPlace) {
      event.preventDefault();
      onPlace(mapToPoint(view.x + view.width / 2, view.y + viewHeight(view.width) / 2));
    }
  };

  const height = viewHeight(view.width);
  const scale = view.width / 360;
  const step = gridStep(view.width);
  const verticalLines: number[] = [];

  for (
    let lng = Math.ceil((view.x - 180) / step) * step;
    lng <= view.x + view.width - 180;
    lng += step
  ) {
    verticalLines.push(lng + 180);
  }

  const horizontalLines: number[] = [];
  const topLatitude = mapToPoint(0, view.y).lat;
  const bottomLatitude = mapToPoint(0, view.y + height).lat;

  for (let lat = Math.ceil(bottomLatitude / step) * step; lat <= topLatitude; lat += step) {
    horizontalLines.push(pointToMap({ lat, lng: 0 }).y);
  }

  return (
    <div className={styles.wrapper}>
      {/* Arrow keys pan the map, + and - zoom, and Enter drops the pin. */}
      {/* eslint-disable jsx-a11y/no-noninteractive-element-interactions, jsx-a11y/no-noninteractive-tabindex -- the map is an application of its own, so it handles the keyboard itself */}
      <div
        aria-label={`${labels.map} ${labels.hint}`}
        className={styles.frame}
        onKeyDown={onKeyDown}
        role="application"
        tabIndex={0}
      >
        {/* eslint-enable jsx-a11y/no-noninteractive-element-interactions, jsx-a11y/no-noninteractive-tabindex */}
        <svg
          aria-hidden="true"
          className={classNames(styles.map, onPlace && styles.placing)}
          onPointerCancel={() => (dragRef.current = null)}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          ref={svgRef}
          viewBox={`${view.x} ${view.y} ${view.width} ${height}`}
        >
          <rect
            className={styles.sea}
            height={WORLD_HEIGHT * 3}
            width={WORLD_WIDTH}
            x={0}
            y={-WORLD_HEIGHT}
          />

          <g className={styles.grid}>
            {verticalLines.map((x) => (
              <line key={`v${x}`} x1={x} x2={x} y1={-WORLD_HEIGHT} y2={WORLD_HEIGHT * 2} />
            ))}

            {horizontalLines.map((y) => (
              <line key={`h${y}`} x1={0} x2={WORLD_WIDTH} y1={y} y2={y} />
            ))}
          </g>

          <path className={styles.land} d={land} />

          {markers.map((marker) => {
            const spot = pointToMap(marker);

            return (
              <g
                className={styles[marker.tone]}
                key={marker.id}
                transform={`translate(${spot.x} ${spot.y}) scale(${scale})`}
              >
                <circle className={styles.pinDot} r={5} />

                <circle className={styles.pinCore} r={1.6} />

                <text className={styles.pinLabel} y={-8}>
                  {marker.label}
                </text>
              </g>
            );
          })}
        </svg>

        <span aria-hidden="true" className={styles.crosshair} />

        <div className={styles.controls}>
          <Button icon="plus" onClick={() => zoomBy(BUTTON_ZOOM)} size="sm" variant="secondary">
            {labels.zoomIn}
          </Button>

          <Button
            icon="minus"
            onClick={() => zoomBy(1 / BUTTON_ZOOM)}
            size="sm"
            variant="secondary"
          >
            {labels.zoomOut}
          </Button>

          <Button
            icon="mode-online"
            onClick={() => setView(WHOLE_WORLD)}
            size="sm"
            variant="secondary"
          >
            {labels.reset}
          </Button>
        </div>
      </div>
    </div>
  );
}

PinMap.displayName = 'PinMap';

export default PinMap;
