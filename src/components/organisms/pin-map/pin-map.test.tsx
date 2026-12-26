// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import PinMap from './pin-map';
import { mapToPoint, viewHeight, WHOLE_WORLD } from './pin-map.geo';
import { PIN_MAP_STUB } from './pin-map.stubs';

describe('PinMap', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(<PinMap {...PIN_MAP_STUB} />);

    expect(await axe(container)).toHaveNoViolations();
  });

  it('drops a pin at the view centre with the keyboard', () => {
    const onPlace = vi.fn();
    render(<PinMap {...PIN_MAP_STUB} onPlace={onPlace} />);

    fireEvent.keyDown(screen.getByRole('application'), { key: 'Enter' });

    const centre = mapToPoint(
      WHOLE_WORLD.x + WHOLE_WORLD.width / 2,
      WHOLE_WORLD.y + viewHeight(WHOLE_WORLD.width) / 2
    );

    expect(onPlace).toHaveBeenCalledWith(centre);
    expect(centre.lng).toBeCloseTo(0);
  });

  it('zooms in with the button so the pin lands somewhere closer', () => {
    const onPlace = vi.fn();
    render(<PinMap {...PIN_MAP_STUB} onPlace={onPlace} />);

    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    fireEvent.keyDown(screen.getByRole('application'), { key: 'ArrowRight' });
    fireEvent.keyDown(screen.getByRole('application'), { key: 'Enter' });

    const point = onPlace.mock.calls[0]?.[0] as { lat: number; lng: number };
    expect(point.lng).toBeGreaterThan(0);
  });
});
