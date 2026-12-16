import type { PinMapLabels, PinMapProps } from './pin-map';

export const PIN_MAP_LABELS: PinMapLabels = {
  hint: 'Drag to pan, scroll to zoom, click to drop a pin.',
  map: 'World map.',
  reset: 'Whole world',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
};

export const PIN_MAP_STUB: PinMapProps = {
  labels: PIN_MAP_LABELS,
  markers: [{ id: 'you', label: 'You', lat: 48.8, lng: 2.3, tone: 'you' }],
  resetKey: 0,
};
