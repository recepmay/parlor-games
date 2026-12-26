// @vitest-environment jsdom
import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { press, sitAt } from '@/libraries/utilities/testing/game-table';

import MapHunt from './map-hunt';

afterEach(() => vi.restoreAllMocks());

describe('a match of Map Hunt', () => {
  it('is played on a map of choice', async () => {
    const onFinish = sitAt(MapHunt);
    press(/^Europe/);
    vi.useRealTimers();
    await screen.findByText(/^Find /, undefined, { timeout: 15_000 });

    const places = screen
      .getAllByRole('button', { name: /^\w/ })
      .filter((element) => element.closest('svg'));

    expect(places.length).toBeGreaterThan(20);
    fireEvent.click(places[0] as Element);
    expect(onFinish).not.toHaveBeenCalled();
  });
});
